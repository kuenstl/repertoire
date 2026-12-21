import { verifyAccess } from "./access";
import * as core from "./core";
import { HttpError, type Env } from "./core";
import { handleMcp } from "./mcp";

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

function safeEqual(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i % y.length || 0];
  return diff === 0;
}

/** null = allowed; otherwise the response to send. */
async function gate(request: Request, env: Env): Promise<Response | null> {
  if (env.ACCESS_TEAM_DOMAIN && env.ACCESS_AUD) {
    return (await verifyAccess(request, env)) ? null : new Response("Nicht angemeldet (Cloudflare Access).", { status: 401 });
  }
  if (env.DEV_OPEN === "1") return null;
  return new Response("Cloudflare Access ist noch nicht konfiguriert: ACCESS_TEAM_DOMAIN und ACCESS_AUD setzen (siehe README).", { status: 503 });
}

async function api(request: Request, env: Env, path: string): Promise<Response> {
  const db = env.DB, m = request.method;
  const body = async () => ((await request.json().catch(() => ({}))) ?? {}) as Record<string, unknown>;
  let match: RegExpExecArray | null;

  if (path === "/api/state" && m === "GET") return json(await core.status(db, env));
  if (path === "/api/plan" && m === "GET") {
    const all = await core.getPlan(db);
    return json({ ...(await core.weekOf(db, core.today(env))), items: all });
  }
  if (path === "/api/week" && m === "POST") return json(await core.setWeek(db, Number((await body()).week), core.today(env)));
  if (path === "/api/sessions" && m === "POST") return json(await core.startSession(db, env, String((await body()).unit)));
  if ((match = /^\/api\/sessions\/(\d+)$/.exec(path))) {
    if (m === "GET") return json(await core.sessionDetail(db, Number(match[1])));
    if (m === "DELETE") return json(await core.deleteSession(db, Number(match[1])));
  }
  if ((match = /^\/api\/sessions\/(\d+)\/log$/.exec(path)) && m === "POST") return json(await core.logItem(db, Number(match[1]), await body()));
  if ((match = /^\/api\/sessions\/(\d+)\/finish$/.exec(path)) && m === "POST") return json(await core.finishSession(db, Number(match[1])));
  throw new HttpError(404, "not found");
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
      const denied = await gate(request, env);
      if (denied) return denied;
      // CSRF: the Access cookie may be sent cross-site; browsers always send Origin with such writes.
      const origin = request.headers.get("Origin");
      if (origin !== null && origin !== url.origin && !["GET", "HEAD"].includes(request.method)) return json({ error: "cross-origin request refused" }, 403);
      if (url.pathname.startsWith("/api/")) return await api(request, env, url.pathname);
      return env.ASSETS.fetch(request);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: "internal error" }, 500);
    }
  },
} satisfies ExportedHandler<Env>;
