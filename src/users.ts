// Who is asking: maps a login to a user id.
import { verifyAccess } from "./access";
import { OWNER, type Env } from "./core";

export interface User { id: number; email: string | null }

export const PLAN_COLUMNS = "phase, unit, pos, label, exercise_id, name, cue, sets, reps, rir, rest, target, target_min, target_max, per_hand, note";

/** The user with this e-mail; on the first login a new one with a copy of the plan template. */
export async function userByEmail(db: D1Database, email: string): Promise<number> {
  const find = () => db.prepare("SELECT id FROM users WHERE email = ?").bind(email).first<number>("id");
  const known = await find();
  if (known) return known;
  // The app sends its first two requests at once. One batch = one transaction, and the second one finds the plan already copied.
  await db.batch([
    db.prepare("INSERT INTO users (email, created_at) VALUES (?, ?) ON CONFLICT(email) DO NOTHING").bind(email, new Date().toISOString()),
    db.prepare("INSERT INTO plans (user_id, status, created_at, activated_at) SELECT id, 'active', created_at, created_at FROM users WHERE email = ? ON CONFLICT DO NOTHING").bind(email),
    db.prepare(`INSERT INTO plan_items (user_id, plan_id, ${PLAN_COLUMNS})
                SELECT u.id, mine.id, ${PLAN_COLUMNS} FROM plan_items p JOIN users u ON u.email = ? JOIN plans mine ON mine.user_id = u.id
                 WHERE p.user_id IS NULL AND NOT EXISTS (SELECT 1 FROM plan_items x WHERE x.user_id = u.id) ORDER BY p.id`).bind(email),
  ]);
  return (await find())!;
}

const refuse = (status: number, message: string) => new Response(message, { status, headers: { "content-type": "text/plain; charset=utf-8" } });

/** The logged-in user, or the response that refuses the request. */
export async function authenticate(request: Request, env: Env): Promise<User | Response> {
  if (env.DEMO === "1") return { id: OWNER, email: null };
  if (env.ACCESS_TEAM_DOMAIN && env.ACCESS_AUD) {
    // Without it the owner would silently get a second, empty history.
    const owner = env.OWNER_EMAIL?.trim().toLowerCase();
    if (!owner) return refuse(503, "OWNER_EMAIL ist noch nicht gesetzt (siehe README).");
    const email = await verifyAccess(request, env);
    if (!email) return refuse(401, "Nicht angemeldet (Cloudflare Access).");
    return { id: email === owner ? OWNER : await userByEmail(env.DB, email), email };
  }
  if (env.DEV_OPEN === "1") return { id: OWNER, email: null };
  return refuse(503, "Cloudflare Access ist noch nicht konfiguriert: ACCESS_TEAM_DOMAIN und ACCESS_AUD setzen (siehe README).");
}
