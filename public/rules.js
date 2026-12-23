// Dates, weeks and units: the rules of the plan. Used by the Worker (src/core.ts) and by the app, which has to know them offline.

export const UNITS = ["A", "B", "C", "C_home"];
/** @type {Record<string, string>} */
export const UNIT_NAMES = { A: "Einheit A", B: "Einheit B", C: "Einheit C", C_home: "Einheit C zuhause" };
export const PHASE_NAMES = ["", "Technik & Gewöhnung", "Kraftaufbau", "Kraft & Power"];
/** @type {Record<number, string>} */
const WEEKDAY_UNIT = { 2: "A", 4: "B", 0: "C" }; // Di, Do, So

/** @param {string} date YYYY-MM-DD */
export const dayNumber = (date) => Math.round(Date.parse(date + "T00:00:00Z") / 86400_000);
/** @param {number} n */
export const fromDayNumber = (n) => new Date(n * 86400_000).toISOString().slice(0, 10);
/** @param {string} date */
const weekday = (date) => new Date(date + "T00:00:00Z").getUTCDay();
/** @param {string} date */
export const monday = (date) => dayNumber(date) - ((weekday(date) + 6) % 7);

/** Start date of the plan if this date is in this week. @param {number} week @param {string} date */
export const startFor = (week, date) => fromDayNumber(monday(date) - (week - 1) * 7);
/** Plan week, not limited to 1..12. @param {string} start @param {string} date */
export const rawWeek = (start, date) => Math.floor((dayNumber(date) - dayNumber(start)) / 7) + 1;
/** @param {string} start @param {string} date */
export function weekInfo(start, date) {
  const raw = rawWeek(start, date);
  const week = Math.min(12, Math.max(1, raw));
  const phase = Math.ceil(week / 4);
  return { week, phase, phase_name: PHASE_NAMES[phase], start_date: start, block_finished: raw > 12, hint: weekHint(week, raw > 12) };
}
/** @param {number} week @param {boolean} finished @returns {string | null} */
export function weekHint(week, finished) {
  if (finished) return "12 Wochen geschafft: neuer Block mit leicht höheren Startgewichten.";
  if (week === 4) return "Woche 4: Gewichte aus Woche 3 halten, Technik verfeinern.";
  if (week === 8) return "Woche 8 = Entlastung: Gewichte halten, ein Drittel weniger Sätze.";
  if (week === 12) return "Woche 12 = Entlastung: Umfang −40 %, optional 3–5-Wdh.-Test bei Kniebeuge und Kreuzheben.";
  return null;
}

/** Deload weeks cut the number of sets, not the weight. @param {number | null} sets @param {number} week @returns {number | null} */
export function setsToday(sets, week) {
  if (sets === null) return null;
  if (week === 8) return Math.max(1, Math.round((sets * 2) / 3));
  if (week === 12) return Math.max(1, Math.round(sets * 0.6));
  return sets;
}

/** The unit of the day, or else the first one still open this week. @param {string} date @param {string[]} done */
export function suggestUnit(date, done) {
  const doneBase = new Set(done.map((u) => (u === "C_home" ? "C" : u)));
  const byDay = WEEKDAY_UNIT[weekday(date)];
  return byDay && !doneBase.has(byDay) ? byDay : (["A", "B", "C"].find((u) => !doneBase.has(u)) ?? "A");
}
