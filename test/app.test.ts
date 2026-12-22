import { env, SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";
// @ts-expect-error plain JS
import advice from "../public/advice.js";
// @ts-expect-error plain JS, generated
import focus from "../public/focus.js";
// @ts-expect-error plain JS, generated
import videos from "../public/videos.js";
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

describe("pictograms", () => {
  it("has a pictogram, a technique view and captions for every exercise", async () => {
    const images = (await env.DB.prepare("SELECT DISTINCT image FROM exercises").all<{ image: string }>()).results.map((r: { image: string }) => r.image);
    expect(images).toHaveLength(49);
    for (const image of images) {
      const name = image.replace(/\.svg$/, "");
      for (const file of [`${name}.svg`, `${name}-fokus.svg`]) {
        const res = await SELF.fetch(`https://app.test/img/${file}`);
        expect([file, res.status, res.headers.get("content-type")]).toEqual([file, 200, "image/svg+xml"]);
        const markers = (await res.text()).split('class="num"').length - 1;
        expect([file, markers]).toEqual([file, file === image ? 0 : (focus as Record<string, unknown[]>)[name].length]);
      }
    }
  });
});

describe("technique advice", () => {
  it("names a mistake, its fix and an easier variant for every exercise", () => {
    expect(Object.keys(advice).sort()).toEqual(Object.keys(focus).sort());
    for (const [name, a] of Object.entries(advice as Record<string, (string | null)[]>)) {
      expect([name, a.length]).toEqual([name, 4]);
      for (const text of a.slice(0, 3)) expect([name, typeof text === "string" && text.length > 3]).toEqual([name, true]);
    }
  });
});

describe("technique videos", () => {
  const get = (path: string, headers: Record<string, string> = {}) => SELF.fetch(`https://app.test${path}`, { headers });
  it("has a video for every exercise of units 1A and 1B, and every listed video exists", async () => {
    const rows = (await env.DB.prepare("SELECT e.image FROM plan_items p JOIN exercises e ON e.id = p.exercise_id WHERE p.phase = 1 AND p.unit IN ('A', 'B')").all<{ image: string }>()).results;
    expect(rows).toHaveLength(17);
    for (const { image } of rows) expect(Object.keys(videos)).toContain(image.replace(/\.svg$/, ""));
    for (const name of Object.keys(videos)) {
      expect(Object.keys(focus)).toContain(name);
      const res = await get(`/video/${name}.mp4`);
      expect([name, res.status, res.headers.get("content-type"), res.headers.get("accept-ranges")]).toEqual([name, 200, "video/mp4", "bytes"]);
      expect((await res.arrayBuffer()).byteLength).toBeGreaterThan(50_000);
    }
  });
  it("answers byte ranges, which Safari needs", async () => {
    const path = "/video/goblet-squat.mp4", whole = new Uint8Array(await (await get(path)).arrayBuffer()), size = whole.length;
    for (const [range, start, end] of [["bytes=0-1", 0, 1], ["bytes=100-", 100, size - 1], ["bytes=-10", size - 10, size - 1], [`bytes=5-${size + 99}`, 5, size - 1]] as const) {
      const res = await get(path, { range });
      expect([range, res.status, res.headers.get("content-range")]).toEqual([range, 206, `bytes ${start}-${end}/${size}`]);
      expect(new Uint8Array(await res.arrayBuffer())).toEqual(whole.slice(start, end + 1));
    }
    const beyond = await get(path, { range: `bytes=${size}-` });
    expect([beyond.status, beyond.headers.get("content-range")]).toEqual([416, `bytes */${size}`]);
    const stale = await get(path, { range: "bytes=0-1", "if-range": '"old"' });
    expect([stale.status, (await stale.arrayBuffer()).byteLength]).toEqual([200, size]);
    expect((await get("/video/none.mp4", { range: "bytes=0-1" })).status).toBe(404);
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
    expect(added.value).toMatchObject({ pos: 2, name: "Face Pull", label: "8" });
    const after = (await tool("get_plan", { phase: 2, unit: "C" })).value;
    expect(after).toHaveLength(before.length + 1);
    expect(after.map((p: any) => p.pos)).toEqual(after.map((_: any, i: number) => i + 1));

    expect((await tool("remove_plan_item", { id: added.value.id })).value).toEqual({ removed: added.value.id });
    expect((await tool("get_plan", { phase: 2, unit: "C" })).value).toHaveLength(before.length);
  });
});

describe("review regressions", () => {
  const reset = () => env.DB.batch(["logs", "sessions", "state"].map((t) => env.DB.prepare(`DELETE FROM ${t}`)));
  const count = (table: string) => env.DB.prepare(`SELECT COUNT(*) AS n FROM ${table}`).first<number>("n");
  const plusDays = (date: string, n: number) => new Date(Date.parse(date) + n * 86400_000).toISOString().slice(0, 10);

  it("counts done units by calendar week, not by plan week", async () => {
    await reset();
    await api("POST", "/api/week", { week: 5 });
    const { today } = (await api("GET", "/api/state")).data;
    await tool("log_session", { date: plusDays(today, -7), unit: "A", week: 5, entries: [] });
    expect((await api("GET", "/api/state")).data.done_units).toEqual([]);
    await tool("log_session", { date: today, unit: "B", week: 5, entries: [] });
    await api("POST", "/api/week", { week: 6 });
    expect((await api("GET", "/api/state")).data.done_units).toEqual(["B"]);
  });

  it("never derives a start date or a clamped week from a backfill", async () => {
    await reset();
    expect((await tool("log_session", { date: "2026-10-06", unit: "A", entries: [] })).isError).toBe(true);
    expect(await count("state")).toBe(0);
    expect((await tool("log_session", { date: "2026-10-06", unit: "A", week: 2, entries: [] })).value.week).toBe(2);
    expect(await count("state")).toBe(0);
    await tool("set_week", { week: 1, as_of_date: "2026-12-21" });
    expect((await tool("log_session", { date: "2026-12-20", unit: "C", entries: [] })).isError).toBe(true);
    expect((await tool("log_session", { date: "2027-03-15", unit: "A", entries: [] })).isError).toBe(true);
  });

  it("moves items and keeps positions contiguous", async () => {
    const list = async () => (await tool("get_plan", { phase: 3, unit: "B" })).value as any[];
    const before = await list();
    const moved = before[4];
    expect((await tool("update_plan_item", { id: moved.id, pos: 1 })).value.pos).toBe(1);
    let now = await list();
    expect(now.map((p) => p.id)).toEqual([moved.id, ...before.filter((p) => p !== moved).map((p) => p.id)]);
    expect(now.map((p) => p.pos)).toEqual(now.map((_, i) => i + 1));
    await tool("update_plan_item", { id: moved.id, pos: 5 });
    expect((await list()).map((p) => p.id)).toEqual(before.map((p) => p.id));
    expect((await tool("update_plan_item", { id: moved.id, pos: "x" })).isError).toBe(true);
    await tool("remove_plan_item", { id: before[2].id });
    now = await list();
    expect(now.map((p) => p.pos)).toEqual(now.map((_, i) => i + 1));
  });

  it("keeps labels unique and refuses ambiguous entries", async () => {
    await reset();
    const items = (await tool("get_plan", { phase: 1, unit: "A" })).value;
    expect((await tool("add_plan_item", { phase: 1, unit: "A", exercise_id: "dead-bug", label: items[0].label })).isError).toBe(true);
    expect((await tool("update_plan_item", { id: items[1].id, label: items[0].label })).isError).toBe(true);
    expect((await tool("update_plan_item", { id: items[1].id, label: items[1].label })).isError).toBe(false);
    const log = (entries: unknown[]) => tool("log_session", { date: "2026-12-15", unit: "A", week: 1, entries });
    expect((await log([{ label: "1" }, { label: "1" }])).value).toContain("more than once");
    await env.DB.prepare("UPDATE plan_items SET label = '1' WHERE id = ?").bind(items[1].id).run();
    expect((await log([{ label: "1" }])).value).toContain("several");
    await env.DB.prepare("UPDATE plan_items SET label = ? WHERE id = ?").bind(items[1].label, items[1].id).run();
  });

  it("keeps the old session when replacing it fails", async () => {
    await reset();
    const args = { date: "2026-12-15", unit: "A", week: 1, entries: [{ label: "1", weight_kg: 20 }] };
    const first = (await tool("log_session", args)).value;
    await env.DB.prepare("CREATE TRIGGER fail_logs BEFORE INSERT ON logs BEGIN SELECT RAISE(ABORT, 'boom'); END").run();
    try {
      expect((await tool("log_session", args)).isError).toBe(true);
    } finally {
      await env.DB.prepare("DROP TRIGGER fail_logs").run();
    }
    expect(await env.DB.prepare("SELECT session_id FROM logs").first("session_id")).toBe(first.session_id);
    expect(await count("sessions")).toBe(1);
  });

  it("replaces a session that is still active in the app", async () => {
    await reset();
    const s = (await api("POST", "/api/sessions", { unit: "A" })).data;
    const r = (await tool("log_session", { date: s.date, unit: "A", entries: [{ label: "1", weight_kg: 20 }, { label: "2" }] })).value;
    expect(r.replaced_sessions).toEqual([s.id]);
    expect((await api("GET", "/api/state")).data.active_session).toBeNull();
    const logs = (await env.DB.prepare("SELECT session_id FROM logs").all()).results;
    expect(logs).toEqual([{ session_id: r.session_id }, { session_id: r.session_id }]);
  });

  it("files a corrected log under the item's current exercise", async () => {
    await reset();
    await api("POST", "/api/week", { week: 6 });
    const s = (await api("POST", "/api/sessions", { unit: "A" })).data;
    const squat = s.items.find((i: any) => i.exercise_id === "lh-kniebeuge");
    const log = (weight_kg: number) => api("POST", `/api/sessions/${s.id}/log`, { plan_item_id: squat.id, status: "done", weight_kg });
    await log(60);
    await tool("update_plan_item", { id: squat.id, exercise_id: "goblet-squat" });
    await log(16);
    expect((await env.DB.prepare("SELECT exercise_id, weight_kg FROM logs").all()).results).toEqual([{ exercise_id: "goblet-squat", weight_kg: 16 }]);
    await tool("update_plan_item", { id: squat.id, exercise_id: "lh-kniebeuge" });
  });

  it("refuses cross-origin writes", async () => {
    const post = (origin: string) => SELF.fetch("https://app.test/api/week", { method: "POST", headers: { origin, "content-type": "text/plain" }, body: '{"week":3}' });
    expect((await post("https://evil.test")).status).toBe(403);
    expect((await post("null")).status).toBe(403);
    expect((await post("https://app.test")).status).toBe(200);
  });

  it("treats split squat weights as per dumbbell in every phase", async () => {
    const rows = (await env.DB.prepare("SELECT DISTINCT per_hand FROM plan_items WHERE exercise_id = 'bulgarian-split-squat'").all()).results;
    expect(rows).toEqual([{ per_hand: 1 }]);
  });
});
