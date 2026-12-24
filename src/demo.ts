// Sample history of the public demo. It has its own Worker and database, see env.demo in wrangler.jsonc.
import { dayNumber, findPlan, fromDayNumber, getPlan, getState, monday, OWNER, putState, today, type Env } from "./core";

const WEEK = 6; // the demo is always in this plan week
const UNIT_OFFSETS = [["A", 1], ["B", 3], ["C", 6]] as const; // days after Monday
const PROGRESS = [0, 0.35, 0.7, 0.7]; // how far up the target range, per week of a phase

interface Item { id: number; phase: number; unit: string; pos: number; exercise_id: string; sets: number | null; reps: string | null; rir: string | null; target_min: number | null; target_max: number | null; step_kg: number }

function weight(it: Item, week: number): number | null {
  if (it.target_min === null) return null;
  const range = (it.target_max ?? it.target_min) - it.target_min;
  return it.target_min + Math.round((range * PROGRESS[(week - 1) % 4]) / it.step_kg) * it.step_kg || null; // 0 kg = bodyweight
}
/** "8–10" × 3 → "10,10,8" */
function reps(it: Item): string | null {
  const m = /^(\d+)(?:–(\d+))?(?: \/ Seite)?$/.exec(it.reps ?? "");
  if (!m || !it.sets) return null;
  return [...Array(it.sets - 1).fill(m[2] ?? m[1]), m[1]].join(",");
}

/** On the first request of a day: throw away what visitors entered and write five and a bit weeks of sample training, ending yesterday. */
export async function resetDemo(env: Env): Promise<void> {
  const db = env.DB, date = today(env);
  if ((await getState(db, OWNER, "demo_day")) === date) return;
  const { id: planId } = await findPlan(db, OWNER), plan = (await getPlan(db, OWNER)) as unknown as Item[];
  const start = monday(date) - (WEEK - 1) * 7;
  const sessions: object[] = [], logs: object[] = [];
  for (let week = 1; week <= WEEK; week++) {
    for (const [base, offset] of UNIT_OFFSETS) {
      const day = start + (week - 1) * 7 + offset;
      if (day >= dayNumber(date)) continue;
      const unit = base === "C" && week === 3 ? "C_home" : base, phase = Math.ceil(week / 4);
      const id = sessions.length + 1, stamp = fromDayNumber(day) + "T17:00:00.000Z";
      sessions.push({ id, date: fromDayNumber(day), week, phase, unit, stamp });
      for (const it of plan.filter((p) => p.phase === phase && p.unit === unit)) {
        const done = (week * 7 + it.pos * 3 + offset) % 19 !== 0; // now and then something is skipped
        logs.push({ session: id, item: it.id, exercise: it.exercise_id, status: done ? "done" : "skipped", weight: done ? weight(it, week) : null,
          reps: done ? reps(it) : null, rir: done ? (/\d/.exec(it.rir ?? "")?.[0] ?? null) : null, stamp });
      }
    }
  }
  // Fixed ids and one transaction: two simultaneous first requests write the same thing twice. JSON, because D1 limits the number of statements.
  await db.batch([
    db.prepare("DELETE FROM logs"),
    db.prepare("DELETE FROM sessions"),
    db.prepare("DELETE FROM state"),
    db.prepare(`INSERT INTO sessions (id, user_id, plan_id, date, week, phase, unit, status, started_at, finished_at)
                SELECT value ->> 'id', ?, ?, value ->> 'date', value ->> 'week', value ->> 'phase', value ->> 'unit', 'done', value ->> 'stamp', value ->> 'stamp' FROM json_each(?)`)
      .bind(OWNER, planId, JSON.stringify(sessions)),
    db.prepare(`INSERT INTO logs (session_id, plan_item_id, exercise_id, status, weight_kg, reps, rir, created_at)
                SELECT value ->> 'session', value ->> 'item', value ->> 'exercise', value ->> 'status', value ->> 'weight', value ->> 'reps', value ->> 'rir', value ->> 'stamp' FROM json_each(?)`)
      .bind(JSON.stringify(logs)),
    putState(db, OWNER, "start_date", fromDayNumber(start)),
    putState(db, OWNER, "demo_day", date),
  ]);
}
