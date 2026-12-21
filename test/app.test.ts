import { env, SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import worker from "../src/index";

const api = async (method: string, path: string, body?: unknown) => {
  const res = await SELF.fetch("https://app.test" + path, { method, headers: { "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, data: (await res.json()) as any };
};
let rpcId = 0;
const mcp = async (method: string, params?: unknown, token = "test-token-123") => {
  const res = await SELF.fetch("https://app.test/mcp/" + token, { method: "POST", body: JSON.stringify({ jsonrpc: "2.0", id: ++rpcId, method, params }) });
  return { status: res.status, data: res.status === 200 ? ((await res.json()) as any) : null };
};
const tool = async (name: string, args: unknown = {}) => {
  const { data } = await mcp("tools/call", { name, arguments: args });
  return { isError: !!data.result.isError, value: data.result.isError ? data.result.content[0].text : JSON.parse(data.result.content[0].text) };
};

describe("seed", () => {
  it("has every card with the right number of exercises", async () => {
    const rows = (await env.DB.prepare("SELECT phase || unit AS k, COUNT(*) AS n FROM plan_items GROUP BY 1").all<{ k: string; n: number }>()).results as { k: string; n: number }[];
    const counts = Object.fromEntries(rows.map((r) => [r.k, r.n]));
    expect(counts).toEqual({
      "1A": 9, "1B": 8, "1C": 8, "2A": 10, "2B": 9, "2C": 8, "3A": 10, "3B": 10, "3C": 8,
      "1C_home": 10, "2C_home": 10, "3C_home": 10, "0warmup": 8, "0cooldown": 4,
    });
  });
  it("gives every exercise an image and every loaded item a numeric target", async () => {
    expect(await env.DB.prepare("SELECT COUNT(*) AS n FROM exercises WHERE image IS NULL").first("n")).toBe(0);
    expect(await env.DB.prepare("SELECT COUNT(*) AS n FROM plan_items WHERE target LIKE '%kg%' AND target_min IS NULL").first("n")).toBe(0);
    expect(await env.DB.prepare("SELECT COUNT(*) AS n FROM plan_items WHERE target_min > target_max").first("n")).toBe(0);
  });
});

describe("training flow", () => {
  it("starts, completes with weight, skips and finishes", async () => {
    await api("POST", "/api/week", { week: 6 });
    const st = (await api("GET", "/api/state")).data;
    expect(st.week).toBe(6);
    expect(st.phase).toBe(2);
    expect(st.active_session).toBeNull();

    const s = (await api("POST", "/api/sessions", { unit: "A" })).data;
    expect(s.items).toHaveLength(10);
    const squat = s.items.find((i: any) => i.exercise_id === "lh-kniebeuge");
    expect(squat).toMatchObject({ sets: 4, sets_today: 4, reps: "5–6", target_min: 40, target_max: 60, current_weight: null });
    expect(squat.video_url).toContain("barbell-back-squat");

    // starting again resumes the active session
    expect((await api("POST", "/api/sessions", { unit: "B" })).data.id).toBe(s.id);

    let after = (await api("POST", `/api/sessions/${s.id}/log`, { plan_item_id: squat.id, status: "done", weight_kg: 52.5, reps: "6,6,5,5", rir: "2" })).data;
    expect(after.items.find((i: any) => i.id === squat.id)).toMatchObject({ current_weight: 52.5, log: { status: "done", weight_kg: 52.5, reps: "6,6,5,5" } });
    after = (await api("POST", `/api/sessions/${s.id}/log`, { plan_item_id: s.items[0].id, status: "skipped" })).data;
    expect(after.items[0].log.status).toBe("skipped");
    after = (await api("POST", `/api/sessions/${s.id}/log`, { plan_item_id: s.items[0].id, status: "open" })).data;
    expect(after.items[0].log).toBeNull();

    expect((await api("POST", `/api/sessions/${s.id}/log`, { plan_item_id: 999999, status: "done" })).status).toBe(400);
    expect((await api("POST", `/api/sessions/${s.id}/log`, { plan_item_id: squat.id, status: "done", weight_kg: "abc" })).status).toBe(400);

    expect((await api("POST", `/api/sessions/${s.id}/finish`)).data.status).toBe("done");
    const end = (await api("GET", "/api/state")).data;
    expect(end.active_session).toBeNull();
    expect(end.done_units).toEqual(["A"]);
    expect(end.suggested_unit).not.toBe("A");
    // the weight carries over into phase 3, where the squat appears again
    const p3 = (await api("GET", "/api/plan")).data.items.find((i: any) => i.phase === 3 && i.exercise_id === "lh-kniebeuge");
    expect(p3.current_weight).toBe(52.5);
  });

  it("cuts sets in the deload weeks", async () => {
    await api("POST", "/api/week", { week: 8 });
    const st = (await api("GET", "/api/state")).data;
    expect(st.hint).toContain("Entlastung");
    const s = (await api("POST", "/api/sessions", { unit: "B" })).data;
    expect(s.items.find((i: any) => i.exercise_id === "lh-kreuzheben")).toMatchObject({ sets: 4, sets_today: 3 });
    expect(s.items.find((i: any) => i.exercise_id === "hip-thrust")).toMatchObject({ sets: 3, sets_today: 2 });
    await api("DELETE", `/api/sessions/${s.id}`);
    expect((await api("GET", "/api/state")).data.active_session).toBeNull();
  });

  it("rejects bad input", async () => {
    expect((await api("POST", "/api/week", { week: 13 })).status).toBe(400);
    expect((await api("POST", "/api/sessions", { unit: "Z" })).status).toBe(400);
    expect((await api("GET", "/api/nope")).status).toBe(404);
  });
});

describe("auth", () => {
  const ctx = {} as ExecutionContext;
  it("refuses app and API until Access is configured", async () => {
    const res = await worker.fetch(new Request("https://app.test/api/state"), { ...env, DEV_OPEN: undefined });
    expect(res.status).toBe(503);
  });
  it("requires a valid Access token when configured", async () => {
    const locked = { ...env, DEV_OPEN: undefined, ACCESS_TEAM_DOMAIN: "team.cloudflareaccess.com", ACCESS_AUD: "aud" };
    expect((await worker.fetch(new Request("https://app.test/api/state"), locked)).status).toBe(401);
    expect((await worker.fetch(new Request("https://app.test/"), locked)).status).toBe(401);
    const forged = new Request("https://app.test/api/state", { headers: { "Cf-Access-Jwt-Assertion": "a.b.c" } });
    expect((await worker.fetch(forged, locked)).status).toBe(401);
  });
  it("hides MCP behind the secret path", async () => {
    expect((await mcp("tools/list", undefined, "wrong")).status).toBe(404);
    expect((await SELF.fetch("https://app.test/mcp", { method: "POST", body: "{}" })).status).toBe(404);
    const noToken = await worker.fetch(new Request("https://app.test/mcp/", { method: "POST", body: "{}" }), { ...env, MCP_TOKEN: "" });
    expect(noToken.status).toBe(404);
  });
});

describe("mcp", () => {
  it("speaks initialize, notifications and tools/list", async () => {
    const init = (await mcp("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } })).data;
    expect(init.result).toMatchObject({ protocolVersion: "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "repertoire" } });
    const note = await SELF.fetch("https://app.test/mcp/test-token-123", { method: "POST", body: JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) });
    expect(note.status).toBe(202);
    const list = (await mcp("tools/list")).data.result.tools;
    expect(list.map((t: any) => t.name)).toEqual(expect.arrayContaining(["get_status", "get_plan", "log_session", "set_week", "update_plan_item", "add_plan_item", "remove_plan_item", "upsert_exercise"]));
    for (const t of list) expect(t.inputSchema.type).toBe("object");
    expect((await mcp("nope")).data.error.code).toBe(-32601);
    expect((await SELF.fetch("https://app.test/mcp/test-token-123")).status).toBe(405);
  });

  it("backfills sessions and sets the week", async () => {
    await env.DB.exec("DELETE FROM logs; DELETE FROM sessions;"); // sessions from the tests above are dated today
    const w = await tool("set_week", { week: 8, as_of_date: "2026-12-21" });
    expect(w.value).toMatchObject({ week: 8, phase: 2, start_date: "2026-11-02" });

    const r = await tool("log_session", {
      date: "2026-12-15", unit: "A",
      entries: [{ label: "1", weight_kg: 55, reps: "6,6,6,5", rir: "2" }, { label: "3a", weight_kg: 10 }, { label: "5", status: "skipped" }],
    });
    expect(r.value).toMatchObject({ week: 7, phase: 2, unit: "A", logged: 3 });
    // re-sending replaces instead of duplicating
    const again = await tool("log_session", { date: "2026-12-15", unit: "A", entries: [{ label: "1", weight_kg: 57.5 }] });
    expect(again.value.replaced_sessions).toEqual([r.value.session_id]);

    const hist = await tool("get_history", { exercise_id: "lh-kniebeuge", limit: 5 });
    expect(hist.value[0]).toMatchObject({ date: "2026-12-15", weight_kg: 57.5, label: "1" });
    const item = (await tool("get_plan", { phase: 2, unit: "A" })).value.find((p: any) => p.label === "1");
    expect(item.current_weight).toBe(57.5);

    expect((await tool("log_session", { date: "2026-12-15", unit: "A", entries: [{ label: "99" }] })).isError).toBe(true);
    expect((await tool("log_session", { date: "15.12.", unit: "A", entries: [] })).isError).toBe(true);
  });

  it("adapts the plan", async () => {
    const before = (await tool("get_plan", { phase: 2, unit: "C" })).value;
    const bench = before.find((p: any) => p.exercise_id === "bankdruecken");
    const up = await tool("update_plan_item", { id: bench.id, sets: 4, target: "2 × 16–22 kg", target_min: 16, target_max: 22 });
    expect(up.value).toMatchObject({ sets: 4, target_min: 16, target_max: 22, reps: "6–8" });
    expect((await tool("update_plan_item", { id: bench.id, exercise_id: "does-not-exist" })).isError).toBe(true);

    const ex = await tool("upsert_exercise", { id: "face-pull", name: "Face Pull", video_url: "https://example.com/v", step_kg: 2.5 });
    expect(ex.value).toMatchObject({ id: "face-pull", name: "Face Pull", step_kg: 2.5 });
    expect((await tool("upsert_exercise", { id: "x y", name: "bad" })).isError).toBe(true);
    expect((await tool("upsert_exercise", { id: "face-pull", video_url: "javascript:alert(1)" })).isError).toBe(true);

    const added = await tool("add_plan_item", { phase: 2, unit: "C", exercise_id: "face-pull", pos: 2, sets: 3, reps: "12", target: "10–15 kg", target_min: 10, target_max: 15 });
    expect(added.value).toMatchObject({ pos: 2, name: "Face Pull", label: "2" });
    const after = (await tool("get_plan", { phase: 2, unit: "C" })).value;
    expect(after).toHaveLength(before.length + 1);
    expect(after.map((p: any) => p.pos)).toEqual(after.map((_: any, i: number) => i + 1));

    expect((await tool("remove_plan_item", { id: added.value.id })).value).toEqual({ removed: added.value.id });
    expect((await tool("get_plan", { phase: 2, unit: "C" })).value).toHaveLength(before.length);
  });
});
