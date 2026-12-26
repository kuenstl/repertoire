// What a plan is judged by: what each exercise trains, what was done, and the check of a plan. Used by MCP only; the app does not need it.
import { fromDayNumber, monday, parseReps, phaseWeeks, requiredUnits, setsToday, totalWeeks } from "../public/rules.js";
import { findPlan, getPlan, getState, HttpError, listPlans, putState, setsOf, today, weekOf, type Env, type Structure } from "./core";

// ---------- what an exercise trains ----------
export const MUSCLES = ["chest", "back", "shoulders", "biceps", "triceps", "quads", "hamstrings", "glutes", "calves", "adductors", "core"] as const;
export const PATTERNS = ["squat", "lunge", "hinge", "hip_extension", "knee_flexion", "push_horizontal", "push_vertical", "pull_horizontal", "pull_vertical", "calves", "core", "carry", "power", "shoulder_health", "mobility"] as const;
export const EQUIPMENT = ["barbell", "rack", "dumbbells", "kettlebell", "bench", "box", "pullup_bar", "band", "ab_wheel", "rowing_machine"] as const;
/** muscles: 1 = a set counts in full, 0.5 = it helps. Jumps, swings and mobility count for no muscle. */
export interface Traits { pattern: string; equipment: string[]; muscles: Record<string, number> }

const t = (pattern: string, equipment: string, full: string, half = ""): Traits => {
  const words = (s: string) => s.split(" ").filter(Boolean);
  return { pattern, equipment: words(equipment), muscles: Object.fromEntries([...words(full).map((m) => [m, 1]), ...words(half).map((m) => [m, 0.5])]) };
};
/** By pictogram name, like everything else that is written per exercise. */
export const TRAITS: Record<string, Traits> = {
  "goblet-squat": t("squat", "kettlebell", "quads", "glutes"),
  "lh-kniebeuge": t("squat", "barbell rack", "quads", "glutes"),
  "bulgarian-split-squat": t("lunge", "dumbbells bench", "quads", "glutes"),
  "step-up": t("lunge", "dumbbells box", "quads", "glutes"),
  "reverse-lunge": t("lunge", "dumbbells", "quads", "glutes"),
  "seitausfallschritt": t("lunge", "kettlebell", "quads", "glutes adductors"),
  "box-jump": t("power", "box", ""),
  "squat-jump-landung": t("power", "", ""),
  "rdl-kh": t("hinge", "dumbbells", "hamstrings", "glutes"),
  "rdl-lh": t("hinge", "barbell", "hamstrings", "glutes"),
  "einbeiniges-rdl": t("hinge", "dumbbells", "hamstrings", "glutes"),
  "einbeiniges-rdl-kg": t("hinge", "", "hamstrings", "glutes"),
  "kb-kreuzheben": t("hinge", "kettlebell", "glutes", "hamstrings"),
  "lh-kreuzheben": t("hinge", "barbell", "glutes", "hamstrings quads"),
  "kb-swing": t("power", "kettlebell", ""),
  "kh-snatch": t("power", "dumbbells", ""),
  "hip-thrust": t("hip_extension", "barbell bench", "glutes", "hamstrings"),
  "glute-bridge": t("hip_extension", "", "glutes", "hamstrings"),
  "einbeinige-glute-bridge": t("hip_extension", "", "glutes", "hamstrings"),
  "hueftabduktion-seitlage": t("hip_extension", "", "", "glutes"),
  "krabben-reach": t("hip_extension", "", "glutes", "hamstrings shoulders core"),
  "beinbeuger-handtuch": t("knee_flexion", "", "hamstrings"),
  "nordic-curl": t("knee_flexion", "", "hamstrings"),
  "wadenheben-stehend": t("calves", "dumbbells", "calves"),
  "wadenheben-sitzend": t("calves", "dumbbells bench", "calves"),
  "wadenheben-boden": t("calves", "", "calves"),
  "pogo-hops": t("power", "", ""),
  "tibialis-wand": t("calves", "", ""),
  "bankdruecken": t("push_horizontal", "dumbbells bench", "chest", "triceps shoulders"),
  "liegestuetz": t("push_horizontal", "", "chest", "triceps shoulders"),
  "liegestuetz-fuesse-erhoeht": t("push_horizontal", "bench", "chest", "triceps shoulders"),
  "spiderman-liegestuetz": t("push_horizontal", "", "chest", "triceps shoulders core"),
  "archer-liegestuetz": t("push_horizontal", "", "chest", "triceps shoulders core"),
  "schulterdruecken": t("push_vertical", "dumbbells", "shoulders", "triceps"),
  "schulterdruecken-kniend": t("push_vertical", "dumbbells", "shoulders", "triceps"),
  "arnold-press": t("push_vertical", "dumbbells", "shoulders", "triceps"),
  "pike-liegestuetz": t("push_vertical", "", "shoulders", "triceps"),
  "wand-pike-liegestuetz": t("push_vertical", "", "shoulders", "triceps core"),
  "wandlauf": t("push_vertical", "", "shoulders core", "triceps"),
  "aussenrotation-band": t("shoulder_health", "band", ""),
  "klimmzug": t("pull_vertical", "pullup_bar", "back", "biceps"),
  "klimmzug-negativ": t("pull_vertical", "pullup_bar box", "back", "biceps"),
  "kh-rudern": t("pull_horizontal", "dumbbells bench", "back", "biceps"),
  "gorilla-row": t("pull_horizontal", "dumbbells", "back", "biceps"),
  "inverted-row": t("pull_horizontal", "barbell rack", "back", "biceps"),
  "ytw": t("shoulder_health", "", "", "back shoulders"),
  "back-widow": t("shoulder_health", "", "back", "shoulders"), // no pull: it would hide that rows and pull-ups are missing
  "bauchlage-schwimmer": t("shoulder_health", "", "", "back shoulders"),
  "band-pull-apart": t("shoulder_health", "band", "", "back shoulders"),
  "dead-hang": t("shoulder_health", "pullup_bar", ""),
  "dead-bug": t("core", "", "core"),
  "dead-bug-kb": t("core", "kettlebell", "core"),
  "hollow-hold": t("core", "", "core"),
  "ab-rollout": t("core", "ab_wheel", "core"),
  "rkc-plank": t("core", "", "core"),
  "stuetz-armheben": t("core", "", "core"),
  "kraehe": t("core", "", "core", "shoulders triceps"),
  "baerenstand": t("core", "", "core", "shoulders quads"),
  "baerengang": t("core", "", "core", "shoulders quads"),
  "boden-leiter": t("core", "", "core", "shoulders glutes"),
  "seitstuetz": t("core", "", "core"),
  "copenhagen": t("core", "bench", "core adductors"),
  "suitcase-carry": t("carry", "kettlebell", "core"),
  "farmers-walk": t("carry", "dumbbells", "core"),
  "pallof-press": t("core", "band", "core"),
  "holzhacker": t("core", "dumbbells", "core"),
  "turkish-get-up": t("core", "kettlebell", "core", "shoulders"),
  "bird-dog": t("core", "", "core"),
  "rudern": t("mobility", "rowing_machine", ""),
  "katze-kuh": t("mobility", "", ""),
  "worlds-greatest-stretch": t("mobility", "", ""),
  "hueftwechsel": t("mobility", "", ""),
  "handgelenk-vorbereitung": t("mobility", "", ""),
  "knie-zur-wand": t("mobility", "", ""),
  "hueftbeuger-stretch": t("mobility", "", ""),
  "adduktoren-rockback": t("mobility", "", ""),
  "bws-rolle": t("mobility", "", ""),
  "wadenstretch": t("mobility", "", ""),
  "atmung": t("mobility", "", ""),
};

/** Traits given through MCP come first, then those of the pictogram. */
const traitsOf = (e: { image?: unknown; traits?: unknown }): Traits | null =>
  e.traits ? (JSON.parse(String(e.traits)) as Traits) : (TRAITS[String(e.image ?? "").replace(/\.svg$/, "")] ?? null);

/** For upsert_exercise: checked and as JSON. */
export function traitsJson(a: Record<string, unknown>): string {
  const muscles = (a.muscles ?? {}) as Record<string, unknown>, equipment = (a.equipment ?? []) as unknown[];
  if (!(PATTERNS as readonly unknown[]).includes(a.pattern)) throw new HttpError(400, `pattern must be one of ${PATTERNS.join(", ")}`);
  for (const [m, share] of Object.entries(muscles)) if (!(MUSCLES as readonly string[]).includes(m) || (share !== 1 && share !== 0.5)) throw new HttpError(400, `muscles: 1 or 0.5 for ${MUSCLES.join(", ")}`);
  if (!Array.isArray(equipment) || equipment.some((e) => !(EQUIPMENT as readonly unknown[]).includes(e))) throw new HttpError(400, `equipment must be a list of ${EQUIPMENT.join(", ")}`);
  return JSON.stringify({ pattern: a.pattern, equipment, muscles });
}
export interface Exercise { id: string; name: string; image: string | null; step_kg: number; traits: Traits | null }
export async function catalogue(db: D1Database): Promise<Exercise[]> {
  const rows = (await db.prepare("SELECT id, name, image, step_kg, traits FROM exercises ORDER BY name").all<Omit<Exercise, "traits"> & { traits: string | null }>()).results;
  return rows.map((e) => ({ ...e, traits: traitsOf(e) }));
}

// ---------- the rules a plan should follow ----------
export const GUIDE = {
  note: "Rules of thumb for a healthy adult with some training experience. [evidence] = backed by the linked reviews, [consensus] = usual coaching practice, not proven. Say so when you explain a plan. Pain, illness or an injury: refer to a professional.",
  rules: [
    "[evidence] Strength: heavy sets (roughly 80 % of the one-repetition maximum, about 3–6 reps), 2–3 or more sets per exercise, main lifts early in the unit. Source 1 (figures from its press release).",
    "[evidence] Muscle: about 10 sets per muscle group and week is a common target; more helps with diminishing returns, less still works. Sources 1, 2.",
    "[evidence] Train every large muscle group at least twice a week; for strength, practising the lift more often helps, partly because it adds sets. Sources 1, 2.",
    "[evidence] Strength does not clearly depend on training close to failure, muscle growth does more. Keep 2–3 reps in reserve on heavy lifts, 1–3 on the rest. Source 3.",
    "[evidence] A full week off did not help and cost some strength in one study, so a lighter week should cut sets and keep the weight, and it is optional. Source 4.",
    "[consensus] Every week: a squat or lunge, a hinge, a horizontal and a vertical push, a horizontal and a vertical pull. At least as many pulling as pushing sets.",
    "[consensus] Move from more reps to fewer in steps (10 → 6–8 → 3–5) instead of one jump, and choose the first weights of a phase from what was logged last.",
    "[consensus] Going up: when all sets reach the top of the rep range with the planned reserve, add 2.5–5 kg on leg lifts, 1–2.5 kg on upper body lifts. After missing the target twice, 10 % less.",
    "[consensus] 4–8 direct core sets a week are enough next to heavy squats, deadlifts and carries.",
    "[consensus] The plan has to fit the life around it: fewer units that are really done beat more that are skipped. Look at what was skipped before adding anything.",
  ],
  sources: [
    "1: ACSM position stand 2026, https://acsm.org/resistance-training-guidelines-update-2026/",
    "2: Weekly volume and frequency, meta-regressions, https://sportrxiv.org/index.php/server/preprint/download/460/967/908 (preprint)",
    "3: Robinson et al. 2024, https://doi.org/10.1007/s40279-024-02069-2",
    "4: Coleman et al. 2024, https://peerj.com/articles/16777",
  ],
  format: "All texts shown in the app are German and short, with 'du'. reps: '6–8', '8 / Seite', '20–30 s', '30 m / Seite' can be tapped set by set in the app; other texts cannot. rest: '90 s', '2–3 min'. Labels '3a' and '3b' are done in turns; label '0' (or '0a', '0b', …) comes before the main exercises.",
};

// ---------- who trains ----------
export interface Profile { goal?: string; days_per_week?: number; minutes_per_session?: number; equipment?: string[]; limits?: string; preferences?: string }
const TEXTS = ["goal", "limits", "preferences"] as const, NUMBERS = { days_per_week: 7, minutes_per_session: 240 } as const;
export const getProfile = async (db: D1Database, user: number) => JSON.parse((await getState(db, user, "profile")) ?? "{}") as Profile;
/** Only the given fields change; null removes one. */
export async function updateProfile(db: D1Database, user: number, a: Record<string, unknown>) {
  const next: Record<string, unknown> = { ...(await getProfile(db, user)) };
  for (const f of TEXTS) if (f in a) next[f] = a[f] === null ? undefined : String(a[f]).slice(0, 1000);
  for (const [f, max] of Object.entries(NUMBERS)) {
    if (!(f in a)) continue;
    const n = Number(a[f]);
    if (a[f] !== null && (!Number.isInteger(n) || n < 1 || n > max)) throw new HttpError(400, `${f} must be 1..${max}`);
    next[f] = a[f] === null ? undefined : n;
  }
  if ("equipment" in a) {
    if (a.equipment !== null && (!Array.isArray(a.equipment) || a.equipment.some((e) => !(EQUIPMENT as readonly unknown[]).includes(e)))) throw new HttpError(400, `equipment must be a list of ${EQUIPMENT.join(", ")}`);
    next.equipment = a.equipment ?? undefined;
  }
  await putState(db, user, "profile", JSON.stringify(next)).run();
  return getProfile(db, user);
}

// ---------- strength ----------
/** Estimated one-repetition maximum (Epley). Above 12 reps the estimate is too rough. Without a noted reserve none is assumed, so the truth is rather higher. */
export const oneRepMax = (kg: number, reps: number, rir = 0) => (kg > 0 && reps > 0 && reps + rir <= 12 ? kg * (1 + (reps + rir) / 30) : null);
/** Weight for this many reps with this reserve, rounded down to a weight that exists. */
export const weightFor = (max: number, reps: number, rir: number, step: number) => Math.floor(max / (1 + (reps + rir) / 30) / step + 1e-9) * step;
const round = (n: number, digits = 1) => Math.round(n * 10 ** digits) / 10 ** digits;
/** "6–8 / Seite" → [6, 8]; null for seconds, metres and free text. */
function repRange(reps: unknown): [number, number] | null {
  const m = /^(\d+)(?:–(\d+))?(?: \/ Seite)?$/.exec(String(reps ?? ""));
  return m ? [Number(m[1]), Number(m[2] ?? m[1])] : null;
}
const LIFTS = new Set(["squat", "lunge", "hinge", "hip_extension", "push_horizontal", "push_vertical", "pull_horizontal", "pull_vertical"]);

interface LogRow {
  date: string; week: number; plan_id: number; unit: string; exercise_id: string; status: string; weight_kg: number | null; reps: string | null; rir: string | null; sets: string | null;
  planned_sets: number | null; planned_reps: string | null; planned_rir: string | null;
}
const logsSince = async (db: D1Database, user: number, from: string) => (await db.prepare(
  `SELECT s.date, s.week, s.plan_id, s.unit, l.exercise_id, l.status, l.weight_kg, l.reps, l.rir, l.sets, p.sets AS planned_sets, p.reps AS planned_reps, p.rir AS planned_rir
     FROM logs l JOIN sessions s ON s.id = l.session_id LEFT JOIN plan_items p ON p.id = l.plan_item_id
    WHERE s.user_id = ? AND s.status = 'done' AND s.date >= ? ORDER BY s.date, s.id, l.id`).bind(user, from).all<LogRow>()).results;

const reserve = (rir: string | null) => (/^\d+/.test(rir ?? "") ? parseInt(rir!, 10) : null);
/** The best estimate from one entry. null for carries, seconds and bodyweight. */
function best(l: LogRow): number | null {
  if (l.planned_reps !== null && /\d (s|m)\b/.test(l.planned_reps)) return null;
  const sets = setsOf(l.sets) ?? (parseReps(l.reps) ?? []).map((reps) => ({ kg: l.weight_kg, reps, rir: reserve(l.rir) }));
  const all = sets.map((s) => oneRepMax(s.kg ?? 0, s.reps, s.rir ?? 0)).filter((n) => n !== null);
  return all.length ? Math.max(...all) : null;
}

const add = (sum: Record<string, number>, traits: Traits | null | undefined, sets: number) => { for (const [m, share] of Object.entries(traits?.muscles ?? {})) sum[m] = (sum[m] ?? 0) + share * sets; };
const byMuscle = (sum: Record<string, number>, over = 1) => Object.fromEntries(MUSCLES.map((m) => [m, round((sum[m] ?? 0) / over)]));

/** What was really done: sets per muscle and week, units, what is skipped, and how the lifts develop. */
async function analyse(db: D1Database, user: number, date: string, weeks: number, exercises: Exercise[], plans: Structure[]) {
  const first = monday(date) - (weeks - 1) * 7, logs = await logsSince(db, user, fromDayNumber(first));
  const sessions = (await db.prepare("SELECT date, week, unit FROM sessions WHERE user_id = ? AND status = 'done' AND date >= ? ORDER BY date, id").bind(user, fromDayNumber(first)).all<{ date: string; week: number; unit: string }>()).results;
  const known = new Map(exercises.map((e) => [e.id, e])), table = new Map<number, { units: string[]; sum: Record<string, number> }>();
  if (sessions.length) for (let m = monday(sessions[0].date); m <= monday(date); m += 7) table.set(m, { units: [], sum: {} });
  for (const s of sessions) table.get(monday(s.date))?.units.push(s.unit);
  let assumed = 0, withRir = 0, wantsRir = 0;
  const skipped: Record<string, { done: number; skipped: number }> = {}, lifts = new Map<string, { date: string; weight_kg: number; reps: string | null; rir: string | null; max: number | null }[]>();
  for (const l of logs) {
    const count = (skipped[l.exercise_id] ??= { done: 0, skipped: 0 });
    count[l.status === "done" ? "done" : "skipped"]++;
    if (l.status !== "done") continue;
    const e = known.get(l.exercise_id), counted = setsOf(l.sets)?.length ?? parseReps(l.reps)?.length, structure = plans.find((p) => p.id === l.plan_id);
    if (counted === undefined) assumed++;
    add(table.get(monday(l.date))!.sum, e?.traits, counted ?? (structure ? setsToday(structure, l.planned_sets, l.week) : l.planned_sets) ?? 0);
    if (/\d/.test(l.planned_rir ?? "")) { wantsRir++; if (reserve(l.rir) !== null) withRir++; }
    if (l.weight_kg && LIFTS.has(e?.traits?.pattern ?? "")) lifts.set(l.exercise_id, [...(lifts.get(l.exercise_id) ?? []), { date: l.date, weight_kg: l.weight_kg, reps: l.reps, rir: l.rir, max: best(l) }]);
  }
  const full = [...table].filter(([m]) => m < monday(date)).map(([, w]) => w), total: Record<string, number> = {};
  for (const w of full) for (const [m, n] of Object.entries(w.sum)) total[m] = (total[m] ?? 0) + n;
  return {
    max: new Map([...lifts].map(([id, list]) => [id, Math.max(...list.map((x) => x.max ?? 0))]).filter(([, n]) => n) as [string, number][]),
    report: {
      from: sessions[0]?.date ?? null, sessions: sessions.length, sessions_per_full_week: full.length ? round(full.reduce((n, w) => n + w.units.length, 0) / full.length) : null,
      sets_per_muscle_per_full_week: full.length ? byMuscle(total, full.length) : null,
      weeks: [...table].map(([m, w]) => ({ monday: fromDayNumber(m), units: w.units, sets_per_muscle: Object.fromEntries(Object.entries(byMuscle(w.sum)).filter(([, n]) => n)) })),
      entries_without_reps_counted_as_planned: assumed, entries_with_reserve_noted: `${withRir} of ${wantsRir}`,
      skipped: Object.entries(skipped).filter(([, n]) => n.skipped).sort((a, b) => b[1].skipped - a[1].skipped).map(([exercise_id, n]) => ({ exercise_id, ...n })),
      lifts: [...lifts].map(([exercise_id, list]) => ({
        exercise_id, times: list.length, first: { date: list[0].date, weight_kg: list[0].weight_kg, reps: list[0].reps },
        last: (({ max: _max, ...x }) => x)(list.at(-1)!), estimated_1rm: list.map((x) => x.max && round(x.max)).filter(Boolean),
      })),
    },
  };
}

export interface CheckItem { phase: number; unit: string; label: string; exercise_id: string; name?: unknown; sets: number | null; reps: string | null; rir: string | null; rest: string | null; target_min: number | null; target_max: number | null }

/** Sets per muscle in a week of a phase, from the required units only. */
const planned = (items: CheckItem[], traits: Map<string, Traits | null>) => {
  const sum: Record<string, number> = {};
  for (const it of items) add(sum, traits.get(it.exercise_id), it.sets ?? 0);
  return sum;
};
/** Rough: 40 s per set, twice that for both sides, plus the rest, which paired exercises share. */
function minutes(items: CheckItem[]) {
  const pair = (it: CheckItem) => /^(\d+)[a-z]$/.exec(it.label)?.[1];
  return Math.round(items.reduce((sum, it) => {
    const m = /^(\d+)(?:–(\d+))? (s|min)$/.exec(it.rest ?? ""), rest = m ? ((Number(m[1]) + Number(m[2] ?? m[1])) / 2) * (m[3] === "min" ? 60 : 1) : 60;
    const group = pair(it) ? items.filter((x) => pair(x) === pair(it)).length : 1;
    return sum + (it.sets ?? 1) * ((/Seite/.test(it.reps ?? "") ? 80 : 40) + rest / group);
  }, 0) / 60);
}
const GROUPS: Record<string, string[]> = { "squat or lunge": ["squat", "lunge"], hinge: ["hinge", "hip_extension"], "horizontal push": ["push_horizontal"], "vertical push": ["push_vertical"], "horizontal pull": ["pull_horizontal"], "vertical pull": ["pull_vertical"] };
const LARGE = ["chest", "back", "shoulders", "quads", "hamstrings", "glutes"];

/** What a plan gives per week and what speaks against it. Findings are hints for the planner, not errors. */
export function checkPlan(structure: Structure, items: CheckItem[], exercises: Exercise[], max: Map<string, number>, profile: Profile, fromPhase = 1) {
  const traits = new Map(exercises.map((e) => [e.id, e.traits])), byId = new Map(exercises.map((e) => [e.id, e])), must = requiredUnits(structure), findings: string[] = [];
  const say = (text: string) => { if (!findings.includes(text)) findings.push(text); };
  if (profile.days_per_week && must.length > profile.days_per_week) say(`${must.length} required units a week, but the profile says ${profile.days_per_week} days: make some optional`);
  const phases = structure.phases.map((phase, i) => {
    const n = i + 1, all = items.filter((it) => it.phase === n), needed = all.filter((it) => must.includes(it.unit)), at = `phase ${n}`;
    const sum = planned(needed, traits), often = (test: (x: Traits) => boolean) => new Set(needed.filter((it) => { const x = traits.get(it.exercise_id); return x && test(x); }).map((it) => it.unit)).size;
    for (const m of LARGE) {
      const sets = sum[m] ?? 0;
      if (sets < 6) say(`${at}: only ${round(sets)} sets a week for ${m} (about 10 is a common target)`);
      else if (sets > 20) say(`${at}: ${round(sets)} sets a week for ${m} is a lot`);
      if (must.length > 1 && often((x) => (x.muscles[m] ?? 0) > 0) < 2) say(`${at}: ${m} is trained in fewer than two units a week`);
    }
    if ((sum.core ?? 0) > 12) say(`${at}: ${round(sum.core)} core sets a week; 4–8 are usually enough and the time is missing elsewhere`);
    for (const [name, patterns] of Object.entries(GROUPS)) if (!often((x) => patterns.includes(x.pattern))) say(`${at}: no ${name}`);
    const count = (kind: string) => needed.filter((it) => traits.get(it.exercise_id)?.pattern.startsWith(kind)).reduce((s, it) => s + (it.sets ?? 0), 0);
    if (count("pull") < count("push")) say(`${at}: fewer pulling (${count("pull")}) than pushing sets (${count("push")})`);
    const units = structure.units.map((u) => {
      const list = all.filter((it) => it.unit === u.id), time = minutes(list);
      if (profile.minutes_per_session && time > profile.minutes_per_session) say(`${at}, unit ${u.id}: about ${time} min without warm-up, but the profile allows ${profile.minutes_per_session}`);
      return { id: u.id, exercises: list.length, sets: list.reduce((s, it) => s + (it.sets ?? 0), 0), about_minutes_without_warmup: time };
    });
    return { phase: n, name: phase.name, weeks: phaseWeeks(structure, n), sets_per_muscle_per_week: byMuscle(sum), units };
  });
  const start_weights: object[] = [];
  for (const it of items) {
    const e = byId.get(it.exercise_id), range = repRange(it.reps), where = `phase ${it.phase}, unit ${it.unit}, ${it.exercise_id}`;
    if (!traits.get(it.exercise_id)) say(`${it.exercise_id}: unknown what it trains, so it is not counted; set pattern and muscles with upsert_exercise`);
    const missing = profile.equipment && traits.get(it.exercise_id)?.equipment.filter((x) => !profile.equipment!.includes(x));
    if (missing?.length) say(`${it.exercise_id} needs ${missing.join(", ")}, which the profile does not list`);
    const before = items.filter((x) => x.phase === it.phase - 1 && x.exercise_id === it.exercise_id).map((x) => repRange(x.reps)?.[0]).filter((x) => x !== undefined);
    if (range && before.length && Math.min(...before) - range[1] >= 4) say(`${where}: the reps drop from ${Math.min(...before)} to ${it.reps} at once; put a step in between`);
    const m = max.get(it.exercise_id);
    if (it.phase !== fromPhase || !range || !m || !e) continue;
    const fits = weightFor(m, range[1], reserve(it.rir) ?? 2, e.step_kg);
    start_weights.push({ unit: it.unit, label: it.label, exercise_id: it.exercise_id, reps: it.reps, rir: it.rir, target_min: it.target_min, target_max: it.target_max, weight_that_fits: fits });
    if (it.target_min !== null && it.target_min > fits * 1.1) say(`${where}: starts at ${it.target_min} kg, but the logged sets suggest about ${fits} kg for ${it.reps} reps`);
    if (it.target_max !== null && it.target_max < fits) say(`${where}: the target ends at ${it.target_max} kg, but the logged sets already suggest about ${fits} kg`);
  }
  return { weeks: totalWeeks(structure), required_units: must, phases, findings, start_weights: { phase: fromPhase, note: "Estimated from the logged sets (Epley). Where no reserve was noted, none is assumed, so the real value is rather higher.", items: start_weights } };
}

/** Everything needed to plan, in one answer. */
export async function trainingContext(db: D1Database, user: number, env: Env, weeks = 8) {
  const date = today(env), n = Math.min(26, Math.max(1, Math.floor(weeks) || 8));
  const [plans, exercises, profile] = [await listPlans(db, user), await catalogue(db), await getProfile(db, user)];
  const active = await findPlan(db, user), at = await weekOf(db, user, date, active);
  const { report } = await analyse(db, user, date, n, exercises, plans.map((p) => p.structure));
  const items = (await getPlan(db, user, at.phase)) as unknown as CheckItem[], must = requiredUnits(active.structure);
  return {
    today: date, profile, profile_missing: ["goal", "days_per_week", "minutes_per_session", "equipment", "limits"].filter((f) => !(f in profile)),
    active_plan: { ...active.structure, week: at.week, phase: at.phase, finished: at.block_finished, done_units: at.done_units, next_unit: at.suggested_unit,
      planned_sets_per_muscle_per_week: byMuscle(planned(items.filter((it) => must.includes(it.unit)), new Map(exercises.map((e) => [e.id, e.traits])))) },
    plans: plans.map((p) => ({ id: p.id, name: p.structure.name, status: p.status, weeks: totalWeeks(p.structure), units: p.structure.units.map((u) => u.id), created_at: p.created_at.slice(0, 10) })),
    trained: report,
    guide: GUIDE,
    exercises: exercises.map(({ id, name, step_kg, traits }) => ({ id, name, step_kg, ...(traits ?? { pattern: null }) })),
  };
}

/** Check a stored plan or a draft that is not stored yet. */
export async function checkFor(db: D1Database, user: number, env: Env, plan: { structure: Structure; status?: string }, items: CheckItem[]) {
  const date = today(env), exercises = await catalogue(db);
  const { max } = await analyse(db, user, date, 8, exercises, []);
  return checkPlan(plan.structure, items.filter((it) => it.phase > 0), exercises, max, await getProfile(db, user), plan.status === "active" ? (await weekOf(db, user, date)).phase : 1);
}
