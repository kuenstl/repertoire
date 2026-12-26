// Dates, weeks, units and sets: the rules of a plan. Used by the Worker (src/) and by the app, which has to know them offline.
// The shape of a plan (phases, units, special weeks) is data: stored with the plan, see src/plans.ts, and sent to the app as state.structure.

/**
 * @typedef {{ name: string, weeks: number }} Phase
 * @typedef {{ id: string, name: string, day?: number | null, optional?: boolean, instead_of?: string | null, own_warmup?: boolean }} Unit  day: 0 = Monday; own_warmup: the unit begins with its own, the common card is left out
 * @typedef {{ week: number, sets: number, hint?: string | null }} SpecialWeek  sets: share of the usual sets; the weight is held
 * @typedef {{ id?: number, name: string, goal?: string | null, pace: string, phases: Phase[], units: Unit[], special_weeks: SpecialWeek[] }} Structure
 * @typedef {{ week: number, date: string, since?: string }} Anchor  the plan stood in this week on this date; sessions count from the week of "since"
 * @typedef {{ week: number, unit: string, date: string, status: string }} Done
 * @typedef {{ kg: number | null, reps: number, rir?: number | null }} LoggedSet
 */

/** The plan of the printed cards: what everybody starts with. @type {Structure} */
export const ORIGINAL = {
  name: "12-Wochen-Plan",
  pace: "calendar",
  phases: [{ name: "Technik & Gewöhnung", weeks: 4 }, { name: "Kraftaufbau", weeks: 4 }, { name: "Kraft & Power", weeks: 4 }],
  units: [{ id: "A", name: "Einheit A", day: 1 }, { id: "B", name: "Einheit B", day: 3 }, { id: "C", name: "Einheit C", day: 6 },
    { id: "C_home", name: "Einheit C zuhause", day: 6, instead_of: "C" },
    { id: "D", name: "Tier-Zirkel", day: 6, instead_of: "C", own_warmup: true }],
  special_weeks: [{ week: 4, sets: 1, hint: "Woche 4: Gewichte aus Woche 3 halten, Technik verfeinern." },
    { week: 8, sets: 2 / 3, hint: "Woche 8 = Entlastung: Gewichte halten, ein Drittel weniger Sätze." },
    { week: 12, sets: 0.6, hint: "Woche 12 = Entlastung: Umfang −40 %, optional 3–5-Wdh.-Test bei Kniebeuge und Kreuzheben." }],
};

// ---------- dates ----------
/** @param {string} date YYYY-MM-DD */
export const dayNumber = (date) => Math.round(Date.parse(date + "T00:00:00Z") / 86400_000);
/** @param {number} n */
export const fromDayNumber = (n) => new Date(n * 86400_000).toISOString().slice(0, 10);
/** 0 = Monday. @param {string} date */
export const weekday = (date) => (new Date(date + "T00:00:00Z").getUTCDay() + 6) % 7;
/** @param {string} date */
export const monday = (date) => dayNumber(date) - weekday(date);

/** Start date of the plan if this date is in this week. @param {number} week @param {string} date */
export const startFor = (week, date) => fromDayNumber(monday(date) - (week - 1) * 7);
/** Plan week, not limited to the length of the plan. @param {string} start @param {string} date */
export const rawWeek = (start, date) => Math.floor((dayNumber(date) - dayNumber(start)) / 7) + 1;

// ---------- the shape of a plan ----------
/** @param {Structure} p */
export const totalWeeks = (p) => p.phases.reduce((sum, x) => sum + x.weeks, 0);
/** Phase (1..n) of a week. @param {Structure} p @param {number} week */
export function phaseOf(p, week) {
  let end = 0;
  const i = p.phases.findIndex((x) => week <= (end += x.weeks));
  return i === -1 ? p.phases.length : i + 1;
}
/** First and last week of a phase. @param {Structure} p @param {number} phase @returns {[number, number]} */
export function phaseWeeks(p, phase) {
  const before = p.phases.slice(0, phase - 1).reduce((sum, x) => sum + x.weeks, 0);
  return [before + 1, before + p.phases[phase - 1].weeks];
}
/** @param {Structure} p @param {string} id */
export const unitName = (p, id) => p.units.find((u) => u.id === id)?.name ?? `Einheit ${id.replace("_home", " zuhause")}`;
/** "C zuhause" and the "Tier-Zirkel" count as C. @param {Structure} p @param {string} id @returns {string} */
export const baseUnit = (p, id) => p.units.find((u) => u.id === id)?.instead_of ?? id;
/** The units a week needs, without variants and optional ones. @param {Structure} p */
export const requiredUnits = (p) => p.units.filter((u) => !u.instead_of && !u.optional).map((u) => u.id);
/** Is there a week in which the weight is held? @param {Structure} p @param {number} week */
export const specialWeek = (p, week) => p.special_weeks.find((x) => x.week === week);

/** @param {Structure} p @param {number} week @param {boolean} finished @returns {string | null} */
export function weekHint(p, week, finished) {
  if (finished) return `${totalWeeks(p)} Wochen geschafft: neuer Block mit leicht höheren Startgewichten.`;
  const special = specialWeek(p, week);
  return special ? (special.hint ?? (special.sets < 1 ? `Woche ${week} = Entlastung: Gewichte halten, weniger Sätze.` : `Woche ${week}: Gewichte halten.`)) : null;
}
/** Special weeks cut the number of sets, not the weight. @param {Structure} p @param {number | null} sets @param {number} week @returns {number | null} */
export const setsToday = (p, sets, week) => (sets === null ? null : Math.max(1, Math.round(sets * (specialWeek(p, week)?.sets ?? 1))));

// ---------- where the plan is ----------
/**
 * Pace "sessions": the plan waits. A week ends on Sunday only if all its units are done; otherwise it goes on in the next calendar week.
 * @param {Structure} p @param {Anchor} anchor @param {string} date @param {Done[]} sessions
 */
export function waitingWeek(p, anchor, date, sessions) {
  const since = monday(anchor.since ?? anchor.date), total = totalWeeks(p), must = requiredUnits(p);
  let week = anchor.week;
  for (let m = monday(anchor.date) + 7; m <= monday(date) && week <= total; m += 7) {
    const done = doneIn(p, sessions.filter((s) => s.week === week && dayNumber(s.date) >= since && dayNumber(s.date) < m)).map((u) => baseUnit(p, u));
    if (must.every((u) => done.includes(u))) week++;
  }
  return week;
}
/** @param {Structure} p @param {Done[]} sessions @returns {string[]} */
const doneIn = (p, sessions) => [...new Set(sessions.filter((s) => s.status === "done").map((s) => s.unit))];

/**
 * Week, phase, what is done and what is next on a day. Only sessions of this plan may be passed.
 * @param {Structure} p @param {{ start_date: string, anchor?: Anchor | null }} at @param {string} date @param {Done[]} sessions
 */
export function position(p, at, date, sessions) {
  const waits = p.pace === "sessions" && !!at.anchor, total = totalWeeks(p), mon = monday(date);
  const raw = waits ? waitingWeek(p, /** @type {Anchor} */ (at.anchor), date, sessions) : rawWeek(at.start_date, date);
  const week = Math.min(total, Math.max(1, raw)), phase = phaseOf(p, week), over = raw > total;
  const since = waits ? monday(at.anchor?.since ?? at.anchor?.date ?? date) : mon;
  // By calendar week, not by stored plan week: that one can be repeated, skipped or stuck at the end. A plan that waits counts its own week.
  const done = doneIn(p, sessions.filter((s) => dayNumber(s.date) >= since && (waits && !over ? s.week === week : dayNumber(s.date) >= mon && dayNumber(s.date) < mon + 7)));
  return {
    week, phase, phase_name: p.phases[phase - 1].name, start_date: at.start_date, block_finished: over, hint: weekHint(p, week, over),
    anchor: waits ? { week: raw, date, since: at.anchor?.since ?? at.anchor?.date } : null,
    done_units: done, suggested_unit: suggestUnit(p, date, done),
  };
}
/** The unit of the day, or else the first one still open this week; an optional one only on its day and when nothing else is open. @param {Structure} p @param {string} date @param {string[]} done */
export function suggestUnit(p, date, done) {
  const finished = new Set(done.map((u) => baseUnit(p, u))), must = requiredUnits(p), open = p.units.filter((u) => !u.instead_of && !finished.has(u.id));
  const needed = open.filter((u) => must.includes(u.id)), today = (/** @type {Unit} */ u) => u.day === weekday(date);
  return (needed.find(today) ?? needed[0])?.id ?? open.find(today)?.id ?? must[0];
}

// ---------- what was done ----------
/** Reps per set: "10,10,8" as the app writes it, or "3 × 10 / Seite" as a card says it. null for any other text. @param {string | null | undefined} s @returns {number[] | null} */
export function parseReps(s) {
  const text = String(s ?? "").trim();
  if (/^\d+(\s*[,/]\s*\d+)*$/.test(text)) return text.split(/[,/]/).map(Number);
  const m = /^(?:(\d+)\s*[×x*]\s*)?(\d+)\s*(?:s|m|Wdh\.?)?\s*(?:\/\s*Seite)?$/i.exec(text), sets = Number(m?.[1] ?? 1);
  return m && sets >= 1 && sets <= 20 ? Array(sets).fill(Number(m[2])) : null;
}
/** One line for a list of sets: the weight most of them were done with (the heavier one if undecided), all reps, and the reserve that was noted last. @param {LoggedSet[]} sets */
export function summarise(sets) {
  const count = new Map();
  for (const { kg } of sets) if (kg !== null) count.set(kg, (count.get(kg) ?? 0) + 1);
  const [weight = null] = [...count].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0] ?? [];
  const rir = sets.map((s) => s.rir ?? null).filter((n) => n !== null).at(-1) ?? null;
  return { weight_kg: /** @type {number | null} */ (weight), reps: sets.map((s) => s.reps).join(","), rir: rir === null ? null : String(rir) };
}
