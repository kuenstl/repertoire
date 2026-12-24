// Plan, week and session logic shared by the HTTP API and the MCP endpoint.
// Every function that touches a plan or a history takes the user's id and must filter by it.
import { dayNumber, fromDayNumber, monday, ORIGINAL, parseReps, phaseOf, position, rawWeek, setsToday, startFor, summarise, totalWeeks, unitName, waitingWeek } from "../public/rules.js";
export { dayNumber, fromDayNumber, monday, setsToday };

export type Structure = import("../public/rules.js").Structure;
type Anchor = import("../public/rules.js").Anchor;
type LoggedSet = import("../public/rules.js").LoggedSet;
export type Position = ReturnType<typeof position>;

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

// ---------- dates & weeks ----------

export function today(env: Env): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: env.TZ || "Europe/Vienna" }).format(new Date());
}
export const isDate = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s));

/** When the app did something. It may send it much later, after training without a connection. Nothing happens in the future. */
const dayOf = (v: unknown, env: Env) => (isDate(v) && v < today(env) ? v : today(env));
const stampOf = (v: unknown) => {
  const t = typeof v === "string" ? Date.parse(v) : NaN;
  return new Date(t < Date.now() ? t : Date.now()).toISOString();
};

export async function getState(db: D1Database, user: number, key: string): Promise<string | null> {
  return (await db.prepare("SELECT value FROM state WHERE user_id = ? AND key = ?").bind(user, key).first<string>("value")) ?? null;
}
/** Statement that stores a value, to run alone or in a batch. */
export const putState = (db: D1Database, user: number, key: string, value: string) =>
  db.prepare("INSERT INTO state (user_id, key, value) VALUES (?, ?, ?) ON CONFLICT(user_id, key) DO UPDATE SET value = excluded.value").bind(user, key, value);

// ---------- which plan, and where it is ----------

export interface Plan { id: number; status: string; structure: Structure; created_at: string; activated_at: string | null }
const toPlan = (row: { id: number; status: string; structure: string | null; created_at: string; activated_at: string | null }): Plan =>
  ({ ...row, structure: { ...(row.structure ? (JSON.parse(row.structure) as Structure) : ORIGINAL), id: row.id } });

export async function listPlans(db: D1Database, user: number): Promise<Plan[]> {
  return (await db.prepare("SELECT id, status, structure, created_at, activated_at FROM plans WHERE user_id = ? ORDER BY id DESC").bind(user).all<Parameters<typeof toPlan>[0]>()).results.map(toPlan);
}
/** The plan with this id if it is the user's; without an id the one the app shows. */
export async function findPlan(db: D1Database, user: number, id?: unknown): Promise<Plan> {
  const active = id === undefined || id === null;
  const row = await db.prepare(`SELECT id, status, structure, created_at, activated_at FROM plans WHERE user_id = ? AND ${active ? "status = 'active'" : "id = ?"}`)
    .bind(...(active ? [user] : [user, Number(id)])).first<Parameters<typeof toPlan>[0]>();
  if (!row) throw new HttpError(404, active ? "no active plan" : "plan not found");
  return toPlan(row);
}

const getAnchor = async (db: D1Database, user: number) => JSON.parse((await getState(db, user, "anchor")) ?? "null") as Anchor | null;
/** Finished sessions of a plan from a day on, as the rules want them. */
const doneSince = async (db: D1Database, user: number, plan: Plan, day: number) =>
  (await db.prepare("SELECT date, week, unit, status FROM sessions WHERE user_id = ? AND plan_id = ? AND status = 'done' AND date >= ? ORDER BY date, id")
    .bind(user, plan.id, fromDayNumber(day)).all<{ date: string; week: number; unit: string; status: string }>()).results;

/** Week, phase and units of the active plan. Week 1 starts on the Monday stored in state.start_date (defaults to the current week). Only call this for the current day; see backfillWeek. */
export async function weekOf(db: D1Database, user: number, date: string, plan?: Plan): Promise<Position> {
  const active = plan ?? (await findPlan(db, user));
  let start = await getState(db, user, "start_date");
  if (!start) {
    start = fromDayNumber(monday(date));
    await db.batch(weekStatements(db, user, 1, date, date));
  }
  const anchor = await getAnchor(db, user);
  return position(active.structure, { start_date: start, anchor }, date, await doneSince(db, user, active, Math.min(monday(date), monday(anchor?.since ?? anchor?.date ?? date))));
}

/** Plan week of a past session. Never stores a start date and never clamps: a wrong guess would file the session under the wrong phase. */
async function backfillWeek(db: D1Database, user: number, plan: Plan, date: string): Promise<number> {
  const total = totalWeeks(plan.structure), range = `week (1..${total})`;
  if (plan.status !== "active") throw new HttpError(400, `plan ${plan.id} is not the active one: pass ${range}`);
  const start = await getState(db, user, "start_date");
  if (!start) throw new HttpError(400, `the plan has no start date yet: pass ${range} or call set_week first`);
  const anchor = plan.structure.pace === "sessions" ? await getAnchor(db, user) : null;
  if (anchor && date < anchor.date) throw new HttpError(400, `the week of ${date} is not known: pass ${range}`);
  const week = anchor ? waitingWeek(plan.structure, anchor, date, await doneSince(db, user, plan, monday(anchor.since ?? anchor.date))) : rawWeek(start, date);
  if (week < 1 || week > total) throw new HttpError(400, `${date} is outside the current ${total}-week block (starts ${start}): pass ${range}`);
  return week;
}

/** Set the week from the app: it was the right one on the day it was set. */
export async function setWeekOn(db: D1Database, user: number, env: Env, a: { week?: unknown; date?: unknown; plan?: unknown }) {
  // Sent late, after another plan was activated: its weeks are different ones.
  if (typeof a.plan === "number" && a.plan !== (await findPlan(db, user)).id) throw new HttpError(409, "the plan has changed");
  return setWeek(db, user, env, Number(a.week), dayOf(a.date, env));
}

export const weekStatements = (db: D1Database, user: number, week: number, asOf: string, now: string) => {
  const date = asOf < now ? asOf : now; // a plan that waits counts from now on, also if it is set for a coming week
  return [putState(db, user, "start_date", startFor(week, asOf)), putState(db, user, "anchor", JSON.stringify({ week, date, since: date } satisfies Anchor))];
};
export function requireWeek(structure: Structure, week: number) {
  const total = totalWeeks(structure);
  if (!Number.isInteger(week) || week < 1 || week > total) throw new HttpError(400, `week must be 1..${total}`);
}
export async function setWeek(db: D1Database, user: number, env: Env, week: number, asOf: string) {
  const plan = await findPlan(db, user);
  requireWeek(plan.structure, week);
  await db.batch(weekStatements(db, user, week, asOf, today(env)));
  return weekOf(db, user, asOf, plan);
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

/** Items of a plan (default: the active one). */
export async function getPlan(db: D1Database, user: number, phase?: number, unit?: string, planId?: number) {
  const where = ["p.user_id = ?1", planId === undefined ? "p.plan_id = (SELECT id FROM plans WHERE user_id = ?1 AND status = 'active')" : "p.plan_id = ?2"];
  const args: unknown[] = planId === undefined ? [user] : [user, planId];
  if (phase !== undefined) (args.push(phase), where.push(`p.phase = ?${args.length}`));
  if (unit !== undefined) (args.push(unit), where.push(`p.unit = ?${args.length}`));
  const sql = ITEM_SQL + " WHERE " + where.join(" AND ") + " ORDER BY p.phase, p.unit, p.pos";
  return (await db.prepare(sql).bind(...args).all<Record<string, unknown>>()).results;
}

// ---------- sessions ----------

interface SessionRow { id: number; plan_id: number | null; date: string; week: number; phase: number; unit: string; status: string; started_at: string | null; finished_at: string | null; note: string | null }

export async function sessionDetail(db: D1Database, user: number, id: number) {
  const session = await db.prepare("SELECT * FROM sessions WHERE id = ? AND user_id = ?").bind(id, user).first<SessionRow>();
  if (!session) throw new HttpError(404, "session not found");
  const { id: planId, structure } = await findPlan(db, user, session.plan_id);
  const items = await getPlan(db, user, session.phase, session.unit, planId);
  // A finished session also shows what has been taken out of the plan since; for those only the exercise is known.
  const logs = (await db.prepare(
    `SELECT l.*, e.name AS exercise_name, e.image, e.step_kg,
            (SELECT MAX(p.per_hand) FROM plan_items p WHERE p.user_id = ?2 AND p.exercise_id = l.exercise_id) AS per_hand
       FROM logs l LEFT JOIN exercises e ON e.id = l.exercise_id WHERE l.session_id = ?1 ORDER BY l.id`).bind(id, user).all<Record<string, unknown>>()).results
    .map(({ image, step_kg, per_hand, ...log }) => ({ log: { ...log, sets: setsOf(log.sets) } as Record<string, unknown>, image, step_kg, per_hand }));
  const byItem = new Map(logs.map((l) => [l.log.plan_item_id, l.log]));
  const last = await lastTime(db, user, session), known = new Set(items.map((it) => it.id));
  const gone = session.status !== "done" ? [] : logs.filter((l) => !known.has(l.log.plan_item_id)).map(({ log, image, step_kg, per_hand }) => ({
    id: log.plan_item_id, phase: session.phase, unit: session.unit, label: "", exercise_id: log.exercise_id, name: log.exercise_name, image, step_kg, per_hand: per_hand ?? 0,
    sets: null, reps: null, target_min: null, target_max: null, sets_today: null, last: last.get(log.exercise_id as string) ?? null, log, removed: true }));
  return {
    ...session,
    unit_name: unitName(structure, session.unit),
    items: [...items.map((it) => ({ ...it, sets_today: setsToday(structure, it.sets as number | null, session.week), last: last.get(it.exercise_id as string) ?? null, log: byItem.get(it.id) ?? null })), ...gone],
  };
}

/** The JSON of logs.sets. */
export const setsOf = (json: unknown) => (typeof json === "string" ? (JSON.parse(json) as LoggedSet[]) : null);

interface LastTime { exercise_id: string; date: string; weight_kg: number | null; reps: string | null; rir: string | null; sets: LoggedSet[] | null }

/** What was logged for each exercise the last time before this session; without a session, the last time ever. */
export async function lastTime(db: D1Database, user: number, session: { date: string; id: number } = { date: "9999-12-31", id: 0 }): Promise<Map<string, Omit<LastTime, "exercise_id">>> {
  const rows = (await db.prepare(
    `SELECT exercise_id, date, weight_kg, reps, rir, sets FROM (
       SELECT l.exercise_id, s.date, l.weight_kg, l.reps, l.rir, l.sets, ROW_NUMBER() OVER (PARTITION BY l.exercise_id ORDER BY s.date DESC, l.id DESC) AS n
         FROM logs l JOIN sessions s ON s.id = l.session_id
        WHERE s.user_id = ?1 AND l.status = 'done' AND (s.date < ?2 OR (s.date = ?2 AND s.id < ?3)))
      WHERE n = 1`).bind(user, session.date, session.id).all<Omit<LastTime, "sets"> & { sets: string | null }>()).results;
  return new Map(rows.map(({ exercise_id, ...rest }) => [exercise_id, { ...rest, sets: setsOf(rest.sets) }]));
}

export async function status(db: D1Database, user: number, env: Env) {
  const date = today(env);
  const plan = await findPlan(db, user), w = await weekOf(db, user, date, plan);
  const active = await db.prepare("SELECT id FROM sessions WHERE user_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1").bind(user).first<number>("id");
  const recent = (await db.prepare(
    `SELECT s.id, s.plan_id, s.date, s.week, s.unit, s.status,
            (SELECT COUNT(*) FROM logs l WHERE l.session_id = s.id AND l.status = 'done') AS done,
            (SELECT COUNT(*) FROM logs l WHERE l.session_id = s.id AND l.status = 'skipped') AS skipped
       FROM sessions s WHERE s.user_id = ? ORDER BY s.date DESC, s.id DESC LIMIT 8`).bind(user).all()).results;
  return {
    today: date, ...w,
    units: plan.structure.units.map(({ id, name }) => ({ id, name })),
    structure: plan.structure,
    active_session: active ? await sessionDetail(db, user, active) : null,
    recent_sessions: recent,
  };
}

export interface StartInput { plan?: unknown; unit?: unknown; date?: unknown; week?: unknown; at?: unknown }

/**
 * Start a unit, or resume the one that is running. With a date (the app always sends one, maybe days later) only the same unit
 * of the same day is resumed: training done offline must not end up in another session, and sending it twice changes nothing.
 */
export async function startSession(db: D1Database, user: number, env: Env, a: StartInput) {
  const unit = String(a.unit), plan = await findPlan(db, user, a.plan); // the plan the app showed, also if another one was activated in the meantime
  if (plan.status === "draft") throw new HttpError(400, "this plan is still a draft");
  requireUnit(plan.structure, unit);
  const date = dayOf(a.date, env);
  const active = (await db.prepare("SELECT id, date, unit, plan_id FROM sessions WHERE user_id = ? AND status = 'active' ORDER BY id DESC").bind(user).all<{ id: number; date: string; unit: string; plan_id: number }>()).results
    .find((s) => a.date === undefined || (s.date === date && s.unit === unit && s.plan_id === plan.id));
  if (active) return sessionDetail(db, user, active.id);
  // The week the app showed decides which exercises were done, also if the plan was moved in the meantime.
  const week = a.week === undefined ? (await weekOf(db, user, today(env))).week : Number(a.week);
  requireWeek(plan.structure, week);
  const r = await db.prepare("INSERT INTO sessions (user_id, plan_id, date, week, phase, unit, status, started_at) VALUES (?, ?, ?, ?, ?, ?, 'active', ?)")
    .bind(user, plan.id, date, week, phaseOf(plan.structure, week), unit, stampOf(a.at)).run();
  return sessionDetail(db, user, r.meta.last_row_id);
}

export function requireUnit(structure: Structure, unit: string) {
  if (!structure.units.some((u) => u.id === unit)) throw new HttpError(400, `unknown unit ${unit}: this plan has ${structure.units.map((u) => u.id).join(", ")}`);
}
export const num = (v: unknown, name: string): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(String(v).replace(",", "."));
  if (!Number.isFinite(n) || n < 0 || n > 1000) throw new HttpError(400, `invalid ${name}`);
  return n;
};
export const text = (v: unknown, max = 200): string | null => (v === null || v === undefined || v === "" ? null : String(v).slice(0, max));

/** Sets with their own weight, reps and reserve. null if there are none; then weight, reps and reserve are given as one line each. */
function loggedSets(v: unknown): LoggedSet[] | null {
  if (v === undefined || v === null || (Array.isArray(v) && !v.length)) return null;
  if (!Array.isArray(v) || v.length > 20) throw new HttpError(400, "sets must be a list of at most 20 sets");
  return v.map((x: { kg?: unknown; weight_kg?: unknown; reps?: unknown; rir?: unknown } | null) => {
    const reps = num(x?.reps, "reps"), rir = num(x?.rir, "rir");
    if (reps === null) throw new HttpError(400, "every set needs reps (a number; seconds or metres where the plan counts those)");
    if (rir !== null && rir > 10) throw new HttpError(400, "invalid rir");
    return { kg: num(x?.kg ?? x?.weight_kg, "weight_kg"), reps, rir };
  });
}
/** Columns weight_kg, reps, rir and sets of an entry that is done. */
function result(a: { weight_kg?: unknown; reps?: unknown; rir?: unknown; sets?: unknown }) {
  const sets = loggedSets(a.sets), line = sets && summarise(sets);
  return { weight: line ? line.weight_kg : num(a.weight_kg, "weight_kg"), reps: text(line?.reps ?? a.reps, 80), rir: text(line?.rir ?? a.rir, 20), sets: sets && JSON.stringify(sets) };
}
const NOTHING = { weight: null, reps: null, rir: null, sets: null };

export interface LogInput { plan_item_id?: number; status?: string; weight_kg?: unknown; reps?: unknown; rir?: unknown; sets?: unknown; note?: unknown; at?: unknown }

/** Complete or skip an exercise; status "open" removes the entry again. */
export async function logItem(db: D1Database, user: number, sessionId: number, input: LogInput) {
  const session = await db.prepare("SELECT * FROM sessions WHERE id = ? AND user_id = ?").bind(sessionId, user).first<SessionRow>();
  if (!session) throw new HttpError(404, "session not found");
  const item = await db.prepare("SELECT id, exercise_id FROM plan_items WHERE id = ? AND user_id = ? AND phase = ? AND unit = ? AND plan_id = ?")
    .bind(input.plan_item_id ?? null, user, session.phase, session.unit, session.plan_id).first<{ id: number; exercise_id: string }>();
  if (!item) throw new HttpError(400, "plan item does not belong to this session");
  if (input.status === "open") {
    await db.prepare("DELETE FROM logs WHERE session_id = ? AND plan_item_id = ?").bind(sessionId, item.id).run();
  } else if (input.status === "done" || input.status === "skipped") {
    const { weight, reps, rir, sets } = input.status === "done" ? result(input) : NOTHING;
    await db.prepare(
      `INSERT INTO logs (session_id, plan_item_id, exercise_id, status, weight_kg, reps, rir, sets, note, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(session_id, plan_item_id) DO UPDATE SET exercise_id = excluded.exercise_id, status = excluded.status, weight_kg = excluded.weight_kg,
         reps = excluded.reps, rir = excluded.rir, sets = excluded.sets, note = excluded.note, created_at = excluded.created_at`)
      .bind(sessionId, item.id, item.exercise_id, input.status, weight, reps, rir, sets, text(input.note), stampOf(input.at)).run();
  } else throw new HttpError(400, "status must be done, skipped or open");
  return sessionDetail(db, user, sessionId);
}

export async function finishSession(db: D1Database, user: number, id: number, at?: unknown) {
  const r = await db.prepare("UPDATE sessions SET status = 'done', finished_at = ? WHERE id = ? AND user_id = ?").bind(stampOf(at), id, user).run();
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

export interface BackfillEntry { label?: string; exercise_id?: string; status?: string; weight_kg?: unknown; reps?: unknown; rir?: unknown; sets?: unknown; note?: unknown }

/** Record a finished session after the fact (e.g. from a photo of a filled-in card). Replaces any session with the same date and unit, finished or still active. */
export async function backfillSession(db: D1Database, user: number, a: { date?: unknown; unit?: unknown; week?: unknown; plan_id?: unknown; note?: unknown; entries?: BackfillEntry[] }) {
  if (!isDate(a.date)) throw new HttpError(400, "date must be YYYY-MM-DD");
  const unit = String(a.unit), plan = await findPlan(db, user, a.plan_id);
  if (plan.status === "draft") throw new HttpError(400, "this plan is still a draft: activate it first");
  requireUnit(plan.structure, unit);
  const week = a.week === undefined || a.week === null ? await backfillWeek(db, user, plan, a.date) : Number(a.week);
  requireWeek(plan.structure, week);
  const phase = phaseOf(plan.structure, week);
  const items = (await db.prepare("SELECT id, label, exercise_id FROM plan_items WHERE plan_id = ? AND phase = ? AND unit = ? ORDER BY pos").bind(plan.id, phase, unit).all<{ id: number; label: string; exercise_id: string }>()).results;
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
    const done = st === "done" ? result(e) : NOTHING;
    return { item, st, ...done, reps: parseReps(done.reps)?.join(",") ?? done.reps, note: text(e.note) }; // "3 × 10" is stored the way the app writes it
  });
  const old = (await db.prepare("SELECT id FROM sessions WHERE user_id = ? AND date = ? AND unit = ?").bind(user, a.date, unit).all<{ id: number }>()).results;
  const stamp = a.date + "T12:00:00.000Z";
  // One batch = one transaction: a failure must not leave the old session deleted. After the deletes, user + date + unit identify the new session.
  const results = await db.batch([
    db.prepare("DELETE FROM logs WHERE session_id IN (SELECT id FROM sessions WHERE user_id = ? AND date = ? AND unit = ?)").bind(user, a.date, unit),
    db.prepare("DELETE FROM sessions WHERE user_id = ? AND date = ? AND unit = ?").bind(user, a.date, unit),
    db.prepare("INSERT INTO sessions (user_id, plan_id, date, week, phase, unit, status, started_at, finished_at, note) VALUES (?, ?, ?, ?, ?, ?, 'done', ?, ?, ?)")
      .bind(user, plan.id, a.date, week, phase, unit, stamp, stamp, text(a.note)),
    ...rows.map((x) =>
      db.prepare(`INSERT INTO logs (session_id, plan_item_id, exercise_id, status, weight_kg, reps, rir, sets, note, created_at)
                  VALUES ((SELECT id FROM sessions WHERE user_id = ? AND date = ? AND unit = ?), ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .bind(user, a.date, unit, x.item.id, x.item.exercise_id, x.st, x.weight, x.reps, x.rir, x.sets, x.note, stamp)),
  ]);
  return { session_id: results[2].meta.last_row_id, date: a.date, week, phase, unit, logged: rows.length, replaced_sessions: old.map((o) => o.id) };
}

export async function history(db: D1Database, user: number, exerciseId?: string, limit = 20) {
  const n = Math.min(200, Math.max(1, Math.floor(Number(limit)) || 20));
  const sql = `SELECT s.id AS session_id, s.date, s.week, s.unit, p.label, l.exercise_id, e.name, l.status, l.weight_kg, l.reps, l.rir, l.sets, l.note
     FROM logs l JOIN sessions s ON s.id = l.session_id JOIN exercises e ON e.id = l.exercise_id
     LEFT JOIN plan_items p ON p.id = l.plan_item_id
     WHERE s.user_id = ?${exerciseId ? " AND l.exercise_id = ?" : ""} ORDER BY s.date DESC, s.id DESC, p.pos LIMIT ?`;
  return (await db.prepare(sql).bind(user, ...(exerciseId ? [exerciseId, n] : [n])).all<Record<string, unknown>>()).results.map((row) => ({ ...row, sets: setsOf(row.sets) }));
}

const ITEM_FIELDS = ["label", "exercise_id", "name", "cue", "sets", "reps", "rir", "rest", "target", "target_min", "target_max", "per_hand", "note", "pos"] as const;
const NUMERIC = new Set(["sets", "target_min", "target_max", "per_hand", "pos"]);

/** The app reads numbers out of these: "8-10/Seite" and "90s" become "8–10 / Seite" and "90 s". */
const tidy = (s: string) => s.trim().replace(/(\d)\s*[-–]\s*(?=\d)/g, "$1–").replace(/(\d)\s*(s|m|min|kg)\b/g, "$1 $2").replace(/\s*\/\s*Seite/gi, " / Seite").replace(/\s+x\s+/g, " × ");
const TIDY = new Set(["reps", "rir", "rest", "target"]);
export function itemValues(a: Record<string, unknown>) {
  const out: [string, unknown][] = [];
  for (const f of ITEM_FIELDS) {
    if (!(f in a)) continue;
    const v = a[f];
    out.push([f, v === null ? null : NUMERIC.has(f) ? num(v, f) : TIDY.has(f) ? tidy(text(v, 300) ?? "") || null : text(v, 300)]);
  }
  return out;
}
async function requireExercise(db: D1Database, id: unknown) {
  if (!(await db.prepare("SELECT 1 FROM exercises WHERE id = ?").bind(id ?? null).first())) throw new HttpError(400, `unknown exercise_id ${id}`);
}

function posIn(v: unknown, max: number): number {
  const n = Number(v);
  if (v === null || !Number.isInteger(n)) throw new HttpError(400, "pos must be an integer");
  return Math.min(max, Math.max(1, n));
}
/** Labels identify items when a card is logged, so they must be unique within a unit. */
async function unitItems(db: D1Database, planId: number, phase: number, unit: string) {
  return (await db.prepare("SELECT id, label FROM plan_items WHERE plan_id = ? AND phase = ? AND unit = ? ORDER BY pos, id").bind(planId, phase, unit).all<{ id: number; label: string }>()).results;
}
function requireFreeLabel(others: { label: string }[], label: unknown) {
  if (others.some((o) => o.label === String(label))) throw new HttpError(400, `label ${label} is already used in this unit`);
}

export async function updatePlanItem(db: D1Database, user: number, a: Record<string, unknown>) {
  const id = Number(a.id);
  const vals = itemValues(a).filter(([f]) => f !== "pos");
  if (!vals.length && !("pos" in a)) throw new HttpError(400, "nothing to update");
  const item = await db.prepare("SELECT plan_id, phase, unit FROM plan_items WHERE id = ? AND user_id = ?").bind(id, user).first<{ plan_id: number; phase: number; unit: string }>();
  if (!item) throw new HttpError(404, "plan item not found");
  if ("exercise_id" in a) await requireExercise(db, a.exercise_id);
  const others = (await unitItems(db, item.plan_id, item.phase, item.unit)).filter((o) => o.id !== id);
  if ("label" in a) requireFreeLabel(others, a.label);
  const stmts: D1PreparedStatement[] = [];
  if (vals.length) stmts.push(db.prepare(`UPDATE plan_items SET ${vals.map(([f]) => `${f} = ?`).join(", ")} WHERE id = ?`).bind(...vals.map(([, v]) => v), id));
  if ("pos" in a) {
    const order = others.map((o) => o.id);
    order.splice(posIn(a.pos, order.length + 1) - 1, 0, id);
    order.forEach((itemId, n) => stmts.push(db.prepare("UPDATE plan_items SET pos = ? WHERE id = ?").bind(n + 1, itemId)));
  }
  await db.batch(stmts);
  return (await getPlan(db, user, item.phase, item.unit, item.plan_id)).find((p) => p.id === id);
}

export async function addPlanItem(db: D1Database, user: number, a: Record<string, unknown>) {
  const phase = Number(a.phase), unit = String(a.unit);
  const plan = await findPlan(db, user, a.plan_id);
  if (!plan.structure.phases[phase - 1]) throw new HttpError(400, `phase must be 1..${plan.structure.phases.length}`);
  requireUnit(plan.structure, unit);
  await requireExercise(db, a.exercise_id);
  const items = await unitItems(db, plan.id, phase, unit);
  const pos = a.pos === undefined ? items.length + 1 : posIn(a.pos, items.length + 1);
  let label = a.label;
  if (label === undefined || label === null || label === "") {
    // Existing labels stay as printed on the card, so take the next free number if this one ("2", or "2a") is in use.
    const used = items.map((it) => parseInt(it.label, 10) || 0);
    label = String(used.includes(pos) ? Math.max(...used) + 1 : pos);
  }
  requireFreeLabel(items, label);
  const vals = itemValues({ ...a, label, pos });
  const results = await db.batch([
    db.prepare("UPDATE plan_items SET pos = pos + 1 WHERE plan_id = ? AND phase = ? AND unit = ? AND pos >= ?").bind(plan.id, phase, unit, pos),
    db.prepare(`INSERT INTO plan_items (user_id, plan_id, phase, unit, ${vals.map(([f]) => f).join(", ")}) VALUES (?, ?, ?, ?, ${vals.map(() => "?").join(", ")})`)
      .bind(user, plan.id, phase, unit, ...vals.map(([, v]) => v)),
  ]);
  return (await getPlan(db, user, phase, unit, plan.id)).find((p) => p.id === results[1].meta.last_row_id);
}

export async function removePlanItem(db: D1Database, user: number, id: number) {
  const item = await db.prepare("SELECT plan_id, phase, unit, pos FROM plan_items WHERE id = ? AND user_id = ?").bind(id, user).first<{ plan_id: number; phase: number; unit: string; pos: number }>();
  if (!item) throw new HttpError(404, "plan item not found");
  await db.batch([
    db.prepare("DELETE FROM plan_items WHERE id = ?").bind(id),
    db.prepare("UPDATE plan_items SET pos = pos - 1 WHERE plan_id = ? AND phase = ? AND unit = ? AND pos > ?").bind(item.plan_id, item.phase, item.unit, item.pos),
  ]);
  return { removed: id }; // logs keep their exercise_id, so history survives
}

/** Exercises are shared by all users: a new name or picture shows up in everybody's plan. */
export async function upsertExercise(db: D1Database, a: Record<string, unknown>, traits?: string) {
  const id = String(a.id ?? "");
  if (!/^[a-z0-9-]{2,60}$/.test(id)) throw new HttpError(400, "id must be a slug (a-z, 0-9, -)");
  const existing = await db.prepare("SELECT name, image, step_kg, traits FROM exercises WHERE id = ?").bind(id).first<Record<string, unknown>>();
  if (!existing && !a.name) throw new HttpError(400, "name is required for a new exercise");
  const row = {
    name: "name" in a ? text(a.name) : existing?.name,
    image: "image" in a ? text(a.image) : (existing?.image ?? null),
    step_kg: "step_kg" in a ? (num(a.step_kg, "step_kg") ?? 2) : (existing?.step_kg ?? 2),
    traits: traits ?? existing?.traits ?? null,
  };
  await db.prepare(
    `INSERT INTO exercises (id, name, image, step_kg, traits) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET name = excluded.name, image = excluded.image, step_kg = excluded.step_kg, traits = excluded.traits`)
    .bind(id, row.name, row.image, row.step_kg, row.traits).run();
  return { id, ...row, traits: row.traits ? JSON.parse(String(row.traits)) : null };
}

export async function listExercises(db: D1Database) {
  return (await db.prepare("SELECT id, name, image, step_kg FROM exercises ORDER BY name").all()).results;
}
