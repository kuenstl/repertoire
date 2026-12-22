// Verifies the Cloudflare Access JWT that Access attaches to every request it lets through.
import type { Env } from "./core";

type Jwk = JsonWebKey & { kid: string };
let cache: { team: string; at: number; keys: Jwk[] } | null = null;

async function accessKeys(team: string, refresh = false): Promise<Jwk[]> {
  if (!refresh && cache && cache.team === team && Date.now() - cache.at < 3600_000) return cache.keys;
  const res = await fetch(`https://${team}/cdn-cgi/access/certs`);
  if (!res.ok) throw new Error(`Access certs: HTTP ${res.status}`);
  const { keys } = (await res.json()) as { keys: Jwk[] };
  cache = { team, at: Date.now(), keys };
  return keys;
}

const b64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const decode = (s: string) => JSON.parse(new TextDecoder().decode(b64url(s)));

/** Returns the authenticated e-mail in lower case, or null if the request carries no valid Access token of a person. */
export async function verifyAccess(request: Request, env: Env): Promise<string | null> {
  const team = env.ACCESS_TEAM_DOMAIN!, aud = env.ACCESS_AUD!;
  const token =
    request.headers.get("Cf-Access-Jwt-Assertion") ??
    /(?:^|;\s*)CF_Authorization=([^;]+)/.exec(request.headers.get("Cookie") ?? "")?.[1];
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const header = decode(parts[0]), payload = decode(parts[1]);
    if (header.alg !== "RS256") return null;
    let jwk = (await accessKeys(team)).find((k) => k.kid === header.kid);
    if (!jwk) jwk = (await accessKeys(team, true)).find((k) => k.kid === header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64url(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
    if (!ok) return null;
    const auds: string[] = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (!auds.includes(aud)) return null;
    if (payload.iss !== `https://${team}`) return null;
    if (typeof payload.exp !== "number" || payload.exp * 1000 < Date.now()) return null;
    return typeof payload.email === "string" && payload.email ? payload.email.trim().toLowerCase() : null; // service tokens have no e-mail
  } catch {
    return null;
  }
}
