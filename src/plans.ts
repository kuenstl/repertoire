// Making and switching plans. Used by MCP: a plan is written as a whole, stored as a draft, and shown in the app once it is activated.
import { requiredUnits, totalWeeks, unitName } from "../public/rules.js";
import { findPlan, getPlan, HttpError, itemValues, num, requireUnit, requireWeek, text, today, weekOf, weekStatements, type Env, type Structure } from "./core";
import { checkFor, type CheckItem } from "./training";
import { PLAN_COLUMNS } from "./users";

const bad = (message: string) => { throw new HttpError(400, message); };
const list = (v: unknown, name: string, min: number, max: number) => {
  if (!Array.isArray(v) || v.length < min || v.length > max) bad(`${name}: ${min} to ${max} entries expected`);
  return v as Record<string, unknown>[];
};
const whole = (v: unknown, name: string, min: number, max: number) => {
  const n = Number(v);
  if (v === null || !Number.isInteger(n) || n < min || n > max) bad(`${name} must be a whole number from ${min} to ${max}`);
  return n;
};

function readStructure(a: Record<string, unknown>): Structure {
  const name = text(a.name, 40) ?? bad("name is required");
  const phases = list(a.phases, "phases", 1, 4).map((p, i) => ({ name: text(p.name, 40) ?? `Phase ${i + 1}`, weeks: whole(p.weeks, `phase ${i + 1}: weeks`, 1, 12) }));
  const units = list(a.units, "units", 1, 6).map((u) => {
    const id = String(u.id);
    if (!/^[A-F](_home)?$/.test(id)) bad(`unit id ${id}: use A to F, or e.g. C_home for a variant at home`);
    return { id, name: text(u.name, 30) ?? `Einheit ${id.replace("_home", " zuhause")}`, day: u.day === undefined || u.day === null ? null : whole(u.day, `unit ${id}: day`, 0, 6),
      ...(u.optional === true ? { optional: true } : {}), ...(u.instead_of ? { instead_of: String(u.instead_of) } : {}), ...(u.own_warmup === true ? { own_warmup: true } : {}) };
  });
  const ids = units.map((u) => u.id);
  if (new Set(ids).size !== ids.length) bad("unit ids must be unique");
  for (const u of units) if (u.instead_of && !units.some((x) => x.id === u.instead_of && x.id !== u.id && !x.instead_of)) bad(`unit ${u.id}: instead_of must name another unit that is no variant itself`);
  const pace = a.pace === undefined ? "sessions" : String(a.pace);
  if (!["sessions", "calendar"].includes(pace)) bad("pace must be sessions or calendar");
  const structure: Structure = { name: name as string, goal: text(a.goal, 200), pace, phases, units, special_weeks: [] };
  if (!requiredUnits(structure).length) bad("at least one unit must be required");
  const total = totalWeeks(structure);
  structure.special_weeks = list(a.special_weeks ?? [], "special_weeks", 0, total).map((w) => {
    const sets = num(w.sets ?? 1, "special_weeks: sets")!;
    if (sets < 0.3 || sets > 1) bad("special_weeks: sets is a share from 0.3 to 1");
    return { week: whole(w.week, "special_weeks: week", 1, total), sets, hint: text(w.hint, 200) };
  });
  if (new Set(structure.special_weeks.map((w) => w.week)).size !== structure.special_weeks.length) bad("special_weeks: every week only once");
  return structure;
}

const de = (n: number) => String(n).replace(".", ",");
const targetText = (min: number | null, max: number | null, perHand: number) =>
  min === null && max === null ? "Körpergewicht" : `${perHand ? "2 × " : ""}${[...new Set([min ?? max, max ?? min])].map((n) => de(n!)).join("–")} kg`;

/** Check and complete what Claude wrote. Throws with the place of the mistake. */
async function readDraft(db: D1Database, user: number, a: Record<string, unknown>) {
  const structure = readStructure(a), known = new Set((await db.prepare("SELECT id FROM exercises").all<{ id: string }>()).results.map((e) => e.id));
  const pos = new Map<string, number>(), labels = new Set<string>();
  const items = list(a.items, "items", 1, 300).map((raw, i) => {
    const at = `items[${i}]`, unit = String(raw.unit), phase = whole(raw.phase, `${at}: phase`, 1, structure.phases.length), key = `${phase}${unit}`;
    requireUnit(structure, unit);
    if (!known.has(String(raw.exercise_id))) bad(`${at}: unknown exercise_id ${raw.exercise_id}; see list_exercises or create it with upsert_exercise`);
    const { pos: _pos, ...given } = raw, v = Object.fromEntries(itemValues(given)) as Record<string, string | number | null>;
    whole(raw.sets, `${at}: sets`, 1, 10);
    if (!v.reps) bad(`${at}: reps are missing`);
    pos.set(key, (pos.get(key) ?? 0) + 1);
    const label = String(v.label ?? pos.get(key));
    if (labels.has(`${key}:${label}`)) bad(`${at}: label ${label} appears twice in phase ${phase}, unit ${unit}`);
    labels.add(`${key}:${label}`);
    const min = (v.target_min ?? null) as number | null, max = (v.target_max ?? null) as number | null, hand = Number(v.per_hand ?? 0);
    if (min !== null && max !== null && min > max) bad(`${at}: target_min is above target_max`);
    return { ...v, phase, unit, label, pos: pos.get(key)!, per_hand: hand, target_min: min ?? max, target_max: max, target: v.target ?? targetText(min, max, hand) };
  });
  for (let n = 1; n <= structure.phases.length; n++) for (const u of structure.units) if (!pos.has(`${n}${u.id}`)) bad(`unit ${u.id} has no exercises in phase ${n}`);
  const card = (kind: "warmup" | "cooldown") => a[kind] === undefined ? null : list(a[kind], kind, 0, 15).map((raw, i) => {
    if (!known.has(String(raw.exercise_id))) bad(`${kind}[${i}]: unknown exercise_id ${raw.exercise_id}`);
    const v = Object.fromEntries(itemValues({ exercise_id: raw.exercise_id, reps: raw.reps ?? null, cue: raw.cue ?? null, note: raw.note ?? null }));
    return { ...v, phase: 0, unit: kind, label: String(i + 1), pos: i + 1, per_hand: 0 };
  });
  const old = (await getPlan(db, user, 0)) as Record<string, unknown>[];
  const cards = (["warmup", "cooldown"] as const).flatMap((kind) => card(kind) ?? old.filter((it) => it.unit === kind));
  return { structure, items: items as unknown as CheckItem[], rows: [...items, ...cards] as Record<string, unknown>[] };
}

const COLUMNS = PLAN_COLUMNS.split(", ");

export async function createPlan(db: D1Database, user: number, env: Env, a: Record<string, unknown>) {
  const { structure, items, rows } = await readDraft(db, user, a);
  // One batch = one transaction, so the newest plan is the one just made. JSON, because D1 limits the number of statements.
  const results = await db.batch([
    db.prepare("INSERT INTO plans (user_id, status, structure, created_at) VALUES (?, 'draft', ?, ?)").bind(user, JSON.stringify(structure), new Date().toISOString()),
    db.prepare(`INSERT INTO plan_items (user_id, plan_id, ${PLAN_COLUMNS})
                SELECT ?1, (SELECT MAX(id) FROM plans WHERE user_id = ?1), ${COLUMNS.map((c) => `value ->> '${c}'`).join(", ")} FROM json_each(?2)`)
      .bind(user, JSON.stringify(rows.map((r) => Object.fromEntries(COLUMNS.map((c) => [c, r[c] ?? null]))))),
  ]);
  return { plan_id: results[0].meta.last_row_id, status: "draft", items: items.length, next: "Show the plan and the findings to the user. Activate it only after they agree.", check: await checkFor(db, user, env, { structure }, items) };
}

/** A stored plan (default: the active one) or a draft that is not stored. */
export async function checkAny(db: D1Database, user: number, env: Env, a: Record<string, unknown>) {
  if (a.draft) {
    const { structure, items } = await readDraft(db, user, a.draft as Record<string, unknown>);
    return checkFor(db, user, env, { structure }, items);
  }
  const plan = await findPlan(db, user, a.plan_id);
  return { plan_id: plan.id, status: plan.status, ...(await checkFor(db, user, env, plan, (await getPlan(db, user, undefined, undefined, plan.id)) as unknown as CheckItem[])) };
}

/** Switch the app to a plan. The one before is archived with everything logged, and can be activated again. */
export async function activatePlan(db: D1Database, user: number, env: Env, a: Record<string, unknown>) {
  if (a.plan_id === undefined || a.plan_id === null) bad("plan_id is required");
  const plan = await findPlan(db, user, a.plan_id), before = await findPlan(db, user), week = a.week === undefined ? 1 : Number(a.week), now = today(env);
  if (plan.status === "active") bad("this plan is active already; use set_week to change its week");
  requireWeek(plan.structure, week);
  const asOf = a.as_of_date === undefined ? now : String(a.as_of_date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(asOf) || isNaN(Date.parse(asOf))) bad("as_of_date must be YYYY-MM-DD");
  const running = await db.prepare("SELECT id, date, unit FROM sessions WHERE user_id = ? AND status = 'active' LIMIT 1").bind(user).first<{ id: number; date: string; unit: string }>();
  if (running) throw new HttpError(409, `${unitName(before.structure, running.unit)} from ${running.date} is still running (session ${running.id}): finish it in the app, or remove it with delete_session if the user agrees`);
  await db.batch([
    db.prepare("UPDATE plans SET status = 'archived' WHERE user_id = ? AND status = 'active'").bind(user),
    db.prepare("UPDATE plans SET status = 'active', activated_at = ? WHERE id = ? AND user_id = ?").bind(new Date().toISOString(), plan.id, user),
    ...weekStatements(db, user, week, asOf, now),
  ]);
  const at = await weekOf(db, user, now);
  return { activated: plan.id, name: plan.structure.name, archived: before.id, week: at.week, phase: at.phase, start_date: at.start_date, next_unit: at.suggested_unit };
}

/** Only drafts: a plan that was in use belongs to the history. */
export async function deletePlan(db: D1Database, user: number, id: unknown) {
  if (id === undefined || id === null) bad("plan_id is required");
  const plan = await findPlan(db, user, id);
  if (plan.status !== "draft") bad(`plan ${plan.id} is ${plan.status}: only drafts can be deleted`);
  await db.batch([
    db.prepare("DELETE FROM plan_items WHERE plan_id = ? AND user_id = ?").bind(plan.id, user),
    db.prepare("DELETE FROM plans WHERE id = ? AND user_id = ? AND status = 'draft'").bind(plan.id, user),
  ]);
  return { deleted: plan.id };
}
