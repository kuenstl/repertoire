// Plan, week and session logic shared by the HTTP API and the MCP endpoint.
// Every function that touches a plan or a history takes the user's id and must filter by it.

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  MCP_TOKEN?: string;
  ACCESS_TEAM_DOMAIN?: string;
  ACCESS_AUD?: string;
  /** Who logs in as the owner (user 1). Everybody else Access lets in gets a user of their own. */
  OWNER_EMAIL?: string;
  DEV_OPEN?: string;
  /** "1" = the public demo: no login, one shared user, reset every day. Has its own database. */
  DEMO?: string;
  TZ?: string;
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** User 1: created by the migration, edited through MCP. */
export const OWNER = 1;

export const UNITS = ["A", "B", "C", "C_home"] as const;
export const UNIT_NAMES: Record<string, string> = { A: "Einheit A", B: "Einheit B", C: "Einheit C", C_home: "Einheit C zuhause" };
const PHASE_NAMES = ["", "Technik & Gewöhnung", "Kraftaufbau", "Kraft & Power"];
const WEEKDAY_UNIT: Record<number, string> = { 2: "A", 4: "B", 0: "C" }; // Di, Do, So

// ---------- dates & weeks ----------

export function today(env: Env): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: env.TZ || "Europe/Vienna" }).format(new Date());
}
const isDate = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s));
export const dayNumber = (date: string) => Math.round(Date.parse(date + "T00:00:00Z") / 86400_000);
export const fromDayNumber = (n: number) => new Date(n * 86400_000).toISOString().slice(0, 10);
const weekday = (date: string) => new Date(date + "T00:00:00Z").getUTCDay();
export const monday = (date: string) => dayNumber(date) - ((weekday(date) + 6) % 7);

export async function getState(db: D1Database, user: number, key: string): Promise<string | null> {
  return (await db.prepare("SELECT value FROM state WHERE user_id = ? AND key = ?").bind(user, key).first<string>("value")) ?? null;
}
/** Statement that stores a value, to run alone or in a batch. */
export const putState = (db: D1Database, user: number, key: string, value: string) =>
  db.prepare("INSERT INTO state (user_id, key, value) VALUES (?, ?, ?) ON CONFLICT(user_id, key) DO UPDATE SET value = excluded.value").bind(user, key, value);

const rawWeek = (start: string, date: string) => Math.floor((dayNumber(date) - dayNumber(start)) / 7) + 1;

/** Week 1 starts on the Monday stored in state.start_date (defaults to the current week). Only call this for the current day; see backfillWeek. */
export async function weekOf(db: D1Database, user: number, date: string) {
  let start = await getState(db, user, "start_date");
  if (!start) {
    start = fromDayNumber(monday(date));
    await putState(db, user, "start_date", start).run();
  }
  const raw = rawWeek(start, date);
  const week = Math.min(12, Math.max(1, raw));
  const phase = Math.ceil(week / 4);
  return { week, phase, phase_name: PHASE_NAMES[phase], start_date: start, block_finished: raw > 12, hint: weekHint(week, raw > 12) };
}

/** Plan week of a past session. Never stores a start date and never clamps: a wrong guess would file the session under the wrong phase. */
async function backfillWeek(db: D1Database, user: number, date: string): Promise<number> {
  const start = await getState(db, user, "start_date");
  if (!start) throw new HttpError(400, "the plan has no start date yet: pass week (1..12) or call set_week first");
  const week = rawWeek(start, date);
  if (week < 1 || week > 12) throw new HttpError(400, `${date} is outside the current 12-week block (starts ${start}): pass week (1..12)`);
  return week;
}

export async function setWeek(db: D1Database, user: number, week: number, asOf: string) {
  if (!Number.isInteger(week) || week < 1 || week > 12) throw new HttpError(400, "week must be 1..12");
  await putState(db, user, "start_date", fromDayNumber(monday(asOf) - (week - 1) * 7)).run();
  return weekOf(db, user, asOf);
}

function weekHint(week: number, finished: boolean): string | null {
  if (finished) return "12 Wochen geschafft: neuer Block mit leicht höheren Startgewichten.";
  if (week === 4) return "Woche 4: Gewichte aus Woche 3 halten, Technik verfeinern.";
  if (week === 8) return "Woche 8 = Entlastung: Gewichte halten, ein Drittel weniger Sätze.";
  if (week === 12) return "Woche 12 = Entlastung: Umfang −40 %, optional 3–5-Wdh.-Test bei Kniebeuge und Kreuzheben.";
  return null;
}

/** Deload weeks cut the number of sets, not the weight. */
export function setsToday(sets: number | null, week: number): number | null {
  if (sets === null) return null;
  if (week === 8) return Math.max(1, Math.round((sets * 2) / 3));
  if (week === 12) return Math.max(1, Math.round(sets * 0.6));
  return sets;
}

// ---------- plan ----------

const ITEM_SQL = `
  SELECT p.id, p.phase, p.unit, p.pos, p.label, p.exercise_id,
         COALESCE(p.name, e.name) AS name, p.cue, p.sets, p.reps, p.rir, p.rest,
         p.target, p.target_min, p.target_max, p.per_hand, p.note,
         e.image, e.step_kg,
         (SELECT l.weight_kg FROM logs l JOIN sessions s ON s.id = l.session_id
           WHERE s.user_id = p.user_id AND l.exercise_id = p.exercise_id AND l.status = 'done' AND l.weight_kg IS NOT NULL
           ORDER BY s.date DESC, l.id DESC LIMIT 1) AS current_weight,
         (SELECT s.date FROM logs l JOIN sessions s ON s.id = l.session_id
           WHERE s.user_id = p.user_id AND l.exercise_id = p.exercise_id AND l.status = 'done' AND l.weight_kg IS NOT NULL
           ORDER BY s.date DESC, l.id DESC LIMIT 1) AS current_weight_date
  FROM plan_items p JOIN exercises e ON e.id = p.exercise_id`;

export async function getPlan(db: D1Database, user: number, phase?: number, unit?: string) {
  const where = ["p.user_id = ?"], args: unknown[] = [user];
  if (phase !== undefined) (where.push("p.phase = ?"), args.push(phase));
  if (unit !== undefined) (where.push("p.unit = ?"), args.push(unit));
  const sql = ITEM_SQL + " WHERE " + where.join(" AND ") + " ORDER BY p.phase, p.unit, p.pos";
  return (await db.prepare(sql).bind(...args).all<Record<string, unknown>>()).results;
}

// ---------- sessions ----------

interface SessionRow { id: number; date: string; week: number; phase: number; unit: string; status: string; started_at: string | null; finished_at: string | null; note: string | null }

export async function sessionDetail(db: D1Database, user: number, id: number) {
  const session = await db.prepare("SELECT * FROM sessions WHERE id = ? AND user_id = ?").bind(id, user).first<SessionRow>();
  if (!session) throw new HttpError(404, "session not found");
  const items = await getPlan(db, user, session.phase, session.unit);
  const logs = (await db.prepare("SELECT l.*, e.name AS exercise_name FROM logs l LEFT JOIN exercises e ON e.id = l.exercise_id WHERE l.session_id = ?").bind(id).all<Record<string, unknown>>()).results;
  const byItem = new Map(logs.map((l) => [l.plan_item_id, l]));
  const last = await lastTime(db, user, session);
  return {
    ...session,
    unit_name: UNIT_NAMES[session.unit] ?? session.unit,
    items: items.map((it) => ({ ...it, sets_today: setsToday(it.sets as number | null, session.week), last: last.get(it.exercise_id as string) ?? null, log: byItem.get(it.id) ?? null })),
  };
}

interface LastTime { exercise_id: string; date: string; weight_kg: number | null; reps: string | null; rir: string | null }

/** What was logged for each exercise the last time before this session. */
async function lastTime(db: D1Database, user: number, session: SessionRow): Promise<Map<string, Omit<LastTime, "exercise_id">>> {
  const rows = (await db.prepare(
    `SELECT exercise_id, date, weight_kg, reps, rir FROM (
       SELECT l.exercise_id, s.date, l.weight_kg, l.reps, l.rir, ROW_NUMBER() OVER (PARTITION BY l.exercise_id ORDER BY s.date DESC, l.id DESC) AS n
         FROM logs l JOIN sessions s ON s.id = l.session_id
        WHERE s.user_id = ?1 AND l.status = 'done' AND (s.date < ?2 OR (s.date = ?2 AND s.id < ?3)))
      WHERE n = 1`).bind(user, session.date, session.id).all<LastTime>()).results;
  return new Map(rows.map(({ exercise_id, ...rest }) => [exercise_id, rest]));
}

export async function status(db: D1Database, user: number, env: Env) {
  const date = today(env);
  const w = await weekOf(db, user, date);
  // By calendar week, not by stored plan week: the plan week can be repeated, skipped or stuck at 12.
  const mon = monday(date);
  const done = (await db.prepare("SELECT DISTINCT unit FROM sessions WHERE user_id = ? AND status = 'done' AND date BETWEEN ? AND ?")
    .bind(user, fromDayNumber(mon), fromDayNumber(mon + 6)).all<{ unit: string }>()).results.map((r) => r.unit);
  const doneBase = new Set(done.map((u) => (u === "C_home" ? "C" : u)));
  const byDay = WEEKDAY_UNIT[weekday(date)];
  const suggested = byDay && !doneBase.has(byDay) ? byDay : (["A", "B", "C"].find((u) => !doneBase.has(u)) ?? "A");
  const active = await db.prepare("SELECT id FROM sessions WHERE user_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1").bind(user).first<number>("id");
  const recent = (await db.prepare(
    `SELECT s.id, s.date, s.week, s.unit, s.status,
            (SELECT COUNT(*) FROM logs l WHERE l.session_id = s.id AND l.status = 'done') AS done,
            (SELECT COUNT(*) FROM logs l WHERE l.session_id = s.id AND l.status = 'skipped') AS skipped
       FROM sessions s WHERE s.user_id = ? ORDER BY s.date DESC, s.id DESC LIMIT 8`).bind(user).all()).results;
  return {
    today: date, ...w, done_units: done, suggested_unit: suggested,
    units: UNITS.map((id) => ({ id, name: UNIT_NAMES[id] })),
    active_session: active ? await sessionDetail(db, user, active) : null,
    recent_sessions: recent,
  };
}

export async function startSession(db: D1Database, user: number, env: Env, unit: string) {
  if (!(UNITS as readonly string[]).includes(unit)) throw new HttpError(400, "unknown unit");
  const active = await db.prepare("SELECT id FROM sessions WHERE user_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1").bind(user).first<number>("id");
  if (active) return sessionDetail(db, user, active);
  const date = today(env);
  const w = await weekOf(db, user, date);
  const r = await db.prepare("INSERT INTO sessions (user_id, date, week, phase, unit, status, started_at) VALUES (?, ?, ?, ?, ?, 'active', ?)")
    .bind(user, date, w.week, w.phase, unit, new Date().toISOString()).run();
  return sessionDetail(db, user, r.meta.last_row_id);
}

const num = (v: unknown, name: string): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(String(v).replace(",", "."));
  if (!Number.isFinite(n) || n < 0 || n > 1000) throw new HttpError(400, `invalid ${name}`);
  return n;
};
const text = (v: unknown, max = 200): string | null => (v === null || v === undefined || v === "" ? null : String(v).slice(0, max));

export interface LogInput { plan_item_id?: number; status?: string; weight_kg?: unknown; reps?: unknown; rir?: unknown; note?: unknown }

/** Complete or skip an exercise; status "open" removes the entry again. */
export async function logItem(db: D1Database, user: number, sessionId: number, input: LogInput) {
  const session = await db.prepare("SELECT * FROM sessions WHERE id = ? AND user_id = ?").bind(sessionId, user).first<SessionRow>();
  if (!session) throw new HttpError(404, "session not found");
  const item = await db.prepare("SELECT id, exercise_id FROM plan_items WHERE id = ? AND user_id = ? AND phase = ? AND unit = ?")
    .bind(input.plan_item_id ?? null, user, session.phase, session.unit).first<{ id: number; exercise_id: string }>();
  if (!item) throw new HttpError(400, "plan item does not belong to this session");
  if (input.status === "open") {
    await db.prepare("DELETE FROM logs WHERE session_id = ? AND plan_item_id = ?").bind(sessionId, item.id).run();
  } else if (input.status === "done" || input.status === "skipped") {
    const done = input.status === "done";
    await db.prepare(
      `INSERT INTO logs (session_id, plan_item_id, exercise_id, status, weight_kg, reps, rir, note, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(session_id, plan_item_id) DO UPDATE SET exercise_id = excluded.exercise_id, status = excluded.status, weight_kg = excluded.weight_kg,
         reps = excluded.reps, rir = excluded.rir, note = excluded.note, created_at = excluded.created_at`)
      .bind(sessionId, item.id, item.exercise_id, input.status, done ? num(input.weight_kg, "weight_kg") : null,
        done ? text(input.reps, 40) : null, done ? text(input.rir, 20) : null, text(input.note), new Date().toISOString()).run();
  } else throw new HttpError(400, "status must be done, skipped or open");
  return sessionDetail(db, user, sessionId);
}

export async function finishSession(db: D1Database, user: number, id: number) {
  const r = await db.prepare("UPDATE sessions SET status = 'done', finished_at = ? WHERE id = ? AND user_id = ?").bind(new Date().toISOString(), id, user).run();
  if (!r.meta.changes) throw new HttpError(404, "session not found");
  return sessionDetail(db, user, id);
}

/** Take back finishing the latest session, e.g. to correct a weight. Only one session can be active. */
export async function reopenSession(db: D1Database, user: number, id: number) {
  const latest = await db.prepare("SELECT id FROM sessions WHERE user_id = ? ORDER BY date DESC, id DESC LIMIT 1").bind(user).first<number>("id");
  const r = await db.prepare(
    `UPDATE sessions SET status = 'active', finished_at = NULL WHERE id = ?1 AND user_id = ?2 AND id = ?3
       AND NOT EXISTS (SELECT 1 FROM sessions WHERE user_id = ?2 AND status = 'active' AND id <> ?1)`).bind(id, user, latest).run();
  if (!r.meta.changes) {
    await sessionDetail(db, user, id); // 404 if it is not the user's
    throw new HttpError(409, "only the latest session can be reopened, and only while no other is active");
  }
  return sessionDetail(db, user, id);
}

export async function deleteSession(db: D1Database, user: number, id: number) {
  await db.batch([
    db.prepare("DELETE FROM logs WHERE session_id IN (SELECT id FROM sessions WHERE id = ? AND user_id = ?)").bind(id, user),
    db.prepare("DELETE FROM sessions WHERE id = ? AND user_id = ?").bind(id, user),
  ]);
  return { deleted: id };
}

// ---------- used by MCP ----------

export interface BackfillEntry { label?: string; exercise_id?: string; status?: string; weight_kg?: unknown; reps?: unknown; rir?: unknown; note?: unknown }

/** Record a finished session after the fact (e.g. from a photo of a filled-in card). Replaces any session with the same date and unit, finished or still active. */
export async function backfillSession(db: D1Database, user: number, a: { date?: unknown; unit?: unknown; week?: unknown; note?: unknown; entries?: BackfillEntry[] }) {
  if (!isDate(a.date)) throw new HttpError(400, "date must be YYYY-MM-DD");
  const unit = String(a.unit);
  if (!(UNITS as readonly string[]).includes(unit)) throw new HttpError(400, "unit must be A, B, C or C_home");
  const week = a.week === undefined || a.week === null ? await backfillWeek(db, user, a.date) : Number(a.week);
  if (!Number.isInteger(week) || week < 1 || week > 12) throw new HttpError(400, "week must be 1..12");
  const phase = Math.ceil(week / 4);
  const items = (await db.prepare("SELECT id, label, exercise_id FROM plan_items WHERE user_id = ? AND phase = ? AND unit = ? ORDER BY pos").bind(user, phase, unit).all<{ id: number; label: string; exercise_id: string }>()).results;
  const seen = new Set<number>();
  const rows = (a.entries ?? []).map((e, n) => {
    const key = e.label ?? e.exercise_id;
    const matches = items.filter((it) => (e.label !== undefined ? it.label === String(e.label) : it.exercise_id === e.exercise_id));
    if (!matches.length) throw new HttpError(400, `entry ${n + 1}: no plan item ${key} in phase ${phase} unit ${unit}`);
    if (matches.length > 1) throw new HttpError(400, `entry ${n + 1}: ${key} matches several plan items in phase ${phase} unit ${unit}; use a unique label`);
    const item = matches[0];
    if (seen.has(item.id)) throw new HttpError(400, `entry ${n + 1}: plan item ${key} appears more than once`);
    seen.add(item.id);
    const st = e.status ?? "done";
    if (st !== "done" && st !== "skipped") throw new HttpError(400, `entry ${n + 1}: status must be done or skipped`);
    return { item, st, weight: st === "done" ? num(e.weight_kg, "weight_kg") : null, reps: text(e.reps, 40), rir: text(e.rir, 20), note: text(e.note) };
  });
  const old = (await db.prepare("SELECT id FROM sessions WHERE user_id = ? AND date = ? AND unit = ?").bind(user, a.date, unit).all<{ id: number }>()).results;
  const stamp = a.date + "T12:00:00.000Z";
  // One batch = one transaction: a failure must not leave the old session deleted. After the deletes, user + date + unit identify the new session.
  const results = await db.batch([
    db.prepare("DELETE FROM logs WHERE session_id IN (SELECT id FROM sessions WHERE user_id = ? AND date = ? AND unit = ?)").bind(user, a.date, unit),
    db.prepare("DELETE FROM sessions WHERE user_id = ? AND date = ? AND unit = ?").bind(user, a.date, unit),
    db.prepare("INSERT INTO sessions (user_id, date, week, phase, unit, status, started_at, finished_at, note) VALUES (?, ?, ?, ?, ?, 'done', ?, ?, ?)")
      .bind(user, a.date, week, phase, unit, stamp, stamp, text(a.note)),
    ...rows.map((x) =>
      db.prepare(`INSERT INTO logs (session_id, plan_item_id, exercise_id, status, weight_kg, reps, rir, note, created_at)
                  VALUES ((SELECT id FROM sessions WHERE user_id = ? AND date = ? AND unit = ?), ?, ?, ?, ?, ?, ?, ?, ?)`)
        .bind(user, a.date, unit, x.item.id, x.item.exercise_id, x.st, x.weight, x.reps, x.rir, x.note, stamp)),
  ]);
  return { session_id: results[2].meta.last_row_id, date: a.date, week, phase, unit, logged: rows.length, replaced_sessions: old.map((o) => o.id) };
}

export async function history(db: D1Database, user: number, exerciseId?: string, limit = 20) {
  const n = Math.min(200, Math.max(1, Math.floor(Number(limit)) || 20));
  const sql = `SELECT s.id AS session_id, s.date, s.week, s.unit, p.label, l.exercise_id, e.name, l.status, l.weight_kg, l.reps, l.rir, l.note
     FROM logs l JOIN sessions s ON s.id = l.session_id JOIN exercises e ON e.id = l.exercise_id
     LEFT JOIN plan_items p ON p.id = l.plan_item_id
     WHERE s.user_id = ?${exerciseId ? " AND l.exercise_id = ?" : ""} ORDER BY s.date DESC, s.id DESC, p.pos LIMIT ?`;
  return (await db.prepare(sql).bind(user, ...(exerciseId ? [exerciseId, n] : [n])).all()).results;
}

const ITEM_FIELDS = ["label", "exercise_id", "name", "cue", "sets", "reps", "rir", "rest", "target", "target_min", "target_max", "per_hand", "note", "pos"] as const;
const NUMERIC = new Set(["sets", "target_min", "target_max", "per_hand", "pos"]);

function itemValues(a: Record<string, unknown>) {
  const out: [string, unknown][] = [];
  for (const f of ITEM_FIELDS) {
    if (!(f in a)) continue;
    const v = a[f];
    out.push([f, v === null ? null : NUMERIC.has(f) ? num(v, f) : text(v, 300)]);
  }
  return out;
}
async function requireExercise(db: D1Database, id: unknown) {
  if (!(await db.prepare("SELECT 1 FROM exercises WHERE id = ?").bind(id ?? null).first())) throw new HttpError(400, `unknown exercise_id ${id}`);
}

function position(v: unknown, max: number): number {
  const n = Number(v);
  if (v === null || !Number.isInteger(n)) throw new HttpError(400, "pos must be an integer");
  return Math.min(max, Math.max(1, n));
}
/** Labels identify items when a card is logged, so they must be unique within a unit. */
async function unitItems(db: D1Database, user: number, phase: number, unit: string) {
  return (await db.prepare("SELECT id, label FROM plan_items WHERE user_id = ? AND phase = ? AND unit = ? ORDER BY pos, id").bind(user, phase, unit).all<{ id: number; label: string }>()).results;
}
function requireFreeLabel(others: { label: string }[], label: unknown) {
  if (others.some((o) => o.label === String(label))) throw new HttpError(400, `label ${label} is already used in this unit`);
}

export async function updatePlanItem(db: D1Database, user: number, a: Record<string, unknown>) {
  const id = Number(a.id);
  const vals = itemValues(a).filter(([f]) => f !== "pos");
  if (!vals.length && !("pos" in a)) throw new HttpError(400, "nothing to update");
  const item = await db.prepare("SELECT phase, unit FROM plan_items WHERE id = ? AND user_id = ?").bind(id, user).first<{ phase: number; unit: string }>();
  if (!item) throw new HttpError(404, "plan item not found");
  if ("exercise_id" in a) await requireExercise(db, a.exercise_id);
  const others = (await unitItems(db, user, item.phase, item.unit)).filter((o) => o.id !== id);
  if ("label" in a) requireFreeLabel(others, a.label);
  const stmts: D1PreparedStatement[] = [];
  if (vals.length) stmts.push(db.prepare(`UPDATE plan_items SET ${vals.map(([f]) => `${f} = ?`).join(", ")} WHERE id = ?`).bind(...vals.map(([, v]) => v), id));
  if ("pos" in a) {
    const order = others.map((o) => o.id);
    order.splice(position(a.pos, order.length + 1) - 1, 0, id);
    order.forEach((itemId, n) => stmts.push(db.prepare("UPDATE plan_items SET pos = ? WHERE id = ?").bind(n + 1, itemId)));
  }
  await db.batch(stmts);
  return (await getPlan(db, user)).find((p) => p.id === id);
}

export async function addPlanItem(db: D1Database, user: number, a: Record<string, unknown>) {
  const phase = Number(a.phase), unit = String(a.unit);
  if (![1, 2, 3].includes(phase) || !(UNITS as readonly string[]).includes(unit)) throw new HttpError(400, "phase must be 1..3 and unit A, B, C or C_home");
  await requireExercise(db, a.exercise_id);
  const items = await unitItems(db, user, phase, unit);
  const pos = a.pos === undefined ? items.length + 1 : position(a.pos, items.length + 1);
  let label = a.label;
  if (label === undefined || label === null || label === "") {
    // Existing labels stay as printed on the card, so take the next free number if this one ("2", or "2a") is in use.
    const used = items.map((it) => parseInt(it.label, 10) || 0);
    label = String(used.includes(pos) ? Math.max(...used) + 1 : pos);
  }
  requireFreeLabel(items, label);
  const vals = itemValues({ ...a, label, pos });
  const results = await db.batch([
    db.prepare("UPDATE plan_items SET pos = pos + 1 WHERE user_id = ? AND phase = ? AND unit = ? AND pos >= ?").bind(user, phase, unit, pos),
    db.prepare(`INSERT INTO plan_items (user_id, phase, unit, ${vals.map(([f]) => f).join(", ")}) VALUES (?, ?, ?, ${vals.map(() => "?").join(", ")})`)
      .bind(user, phase, unit, ...vals.map(([, v]) => v)),
  ]);
  return (await getPlan(db, user, phase, unit)).find((p) => p.id === results[1].meta.last_row_id);
}

export async function removePlanItem(db: D1Database, user: number, id: number) {
  const item = await db.prepare("SELECT phase, unit, pos FROM plan_items WHERE id = ? AND user_id = ?").bind(id, user).first<{ phase: number; unit: string; pos: number }>();
  if (!item) throw new HttpError(404, "plan item not found");
  await db.batch([
    db.prepare("DELETE FROM plan_items WHERE id = ?").bind(id),
    db.prepare("UPDATE plan_items SET pos = pos - 1 WHERE user_id = ? AND phase = ? AND unit = ? AND pos > ?").bind(user, item.phase, item.unit, item.pos),
  ]);
  return { removed: id }; // logs keep their exercise_id, so history survives
}

/** Exercises are shared by all users: a new name or picture shows up in everybody's plan. */
export async function upsertExercise(db: D1Database, a: Record<string, unknown>) {
  const id = String(a.id ?? "");
  if (!/^[a-z0-9-]{2,60}$/.test(id)) throw new HttpError(400, "id must be a slug (a-z, 0-9, -)");
  const existing = await db.prepare("SELECT name, image, step_kg FROM exercises WHERE id = ?").bind(id).first<Record<string, unknown>>();
  if (!existing && !a.name) throw new HttpError(400, "name is required for a new exercise");
  const row = {
    name: "name" in a ? text(a.name) : existing?.name,
    image: "image" in a ? text(a.image) : (existing?.image ?? null),
    step_kg: "step_kg" in a ? (num(a.step_kg, "step_kg") ?? 2) : (existing?.step_kg ?? 2),
  };
  await db.prepare(
    `INSERT INTO exercises (id, name, image, step_kg) VALUES (?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET name = excluded.name, image = excluded.image, step_kg = excluded.step_kg`)
    .bind(id, row.name, row.image, row.step_kg).run();
  return { id, ...row };
}

export async function listExercises(db: D1Database) {
  return (await db.prepare("SELECT id, name, image, step_kg FROM exercises ORDER BY name").all()).results;
}
