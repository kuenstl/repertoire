import * as core from "./core";
import { HttpError, type Env } from "./core";
import { resetDemo } from "./demo";
import { handleMcp } from "./mcp";
import { authenticate, type User } from "./users";

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

function safeEqual(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i % y.length || 0];
  return diff === 0;
}

async function api(request: Request, env: Env, user: User, path: string): Promise<Response> {
  const db = env.DB, me = user.id, m = request.method;
  const body = async () => ((await request.json().catch(() => ({}))) ?? {}) as Record<string, unknown>;
  let match: RegExpExecArray | null;

  // Entries kept on a phone belong to whoever made them, and somebody else may have logged in there since.
  const by = request.headers.get("x-user-id");
  if (by !== null && Number(by) !== me) throw new HttpError(412, "entry of another user");

  if (path === "/api/state" && m === "GET") return json({ ...(await core.status(db, me, env)), account: { id: me, email: user.email, demo: env.DEMO === "1" } });
  if (path === "/api/plan" && m === "GET") {
    const plan = await core.findPlan(db, me), w = await core.weekOf(db, me, core.today(env), plan);
    // "last" is for starting a session without a connection, see public/store.js.
    const last = await core.lastTime(db, me);
    const items = (await core.getPlan(db, me)).map((it) => ({ ...it, last: last.get(it.exercise_id as string) ?? null,
      ...(it.phase === w.phase && { sets_today: core.setsToday(plan.structure, it.sets as number | null, w.week) }) }));
    return json({ ...w, items });
  }
  if (path === "/api/exercises" && m === "GET") return json(await core.listExercises(db));
  if (path === "/api/week" && m === "POST") return json(await core.setWeekOn(db, me, env, await body()));
  if (path === "/api/sessions" && m === "POST") return json(await core.startSession(db, me, env, await body()));
  if ((match = /^\/api\/sessions\/(\d+)$/.exec(path))) {
    if (m === "GET") return json(await core.sessionDetail(db, me, Number(match[1])));
    if (m === "DELETE") return json(await core.deleteSession(db, me, Number(match[1])));
  }
  if ((match = /^\/api\/sessions\/(\d+)\/log$/.exec(path)) && m === "POST") return json(await core.logItem(db, me, Number(match[1]), await body()));
  if ((match = /^\/api\/sessions\/(\d+)\/finish$/.exec(path)) && m === "POST") return json(await core.finishSession(db, me, Number(match[1]), (await body()).at));
  if ((match = /^\/api\/sessions\/(\d+)\/reopen$/.exec(path)) && m === "POST") return json(await core.reopenSession(db, me, Number(match[1])));
  throw new HttpError(404, "not found");
}

/** Static file. Assets ignore Range and always send the whole file, but Safari plays a video only from a server that answers ranges. */
async function asset(request: Request, env: Env, path: string): Promise<Response> {
  const res = await env.ASSETS.fetch(request);
  if (!path.startsWith("/video/") || request.method !== "GET" || res.status !== 200) return res;
  const headers = new Headers(res.headers);
  headers.set("accept-ranges", "bytes");
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  const ifRange = request.headers.get("if-range");
  if (!range || (!range[1] && !range[2]) || (ifRange && ifRange !== headers.get("etag"))) return new Response(res.body, { headers });
  const file = await res.arrayBuffer(), size = file.byteLength; // at most a few MB
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2])); // "-500" = the last 500 bytes
  const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  headers.delete("content-length");
  if (start > end) {
    headers.set("content-range", `bytes */${size}`);
    return new Response(null, { status: 416, headers });
  }
  headers.set("content-range", `bytes ${start}-${end}/${size}`);
  return new Response(file.slice(start, end + 1), { status: 206, headers });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    try {
      if (url.pathname === "/mcp" || url.pathname.startsWith("/mcp/")) {
        // Not behind Access (connectors can't log in): the secret in the path is the credential.
        const token = url.pathname.slice(5);
        if (!env.MCP_TOKEN || env.MCP_TOKEN.length < 8 || !safeEqual(token, env.MCP_TOKEN)) return new Response("Not found", { status: 404 });
        return await handleMcp(request, env);
      }
      const user = await authenticate(request, env);
      if (user instanceof Response) return user;
      // CSRF: the Access cookie may be sent cross-site; browsers always send Origin with such writes.
      const origin = request.headers.get("Origin");
      if (origin !== null && origin !== url.origin && !["GET", "HEAD"].includes(request.method)) return json({ error: "cross-origin request refused" }, 403);
      if (url.pathname.startsWith("/api/")) {
        if (env.DEMO === "1") await resetDemo(env);
        return await api(request, env, user, url.pathname);
      }
      return await asset(request, env, url.pathname);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: "internal error" }, 500);
    }
  },
} satisfies ExportedHandler<Env>;
