import { env, SELF } from "cloudflare:test";
import { beforeAll, afterAll, describe, expect, it, vi } from "vitest";
import advice from "../public/advice.js";
import focus from "../public/focus.js";
import muscles, { groups } from "../public/muscles.js";
import { ORIGINAL, parseReps, position, setsToday, summarise } from "../public/rules.js";
import { combine } from "../public/store.js";
import { repeats, stage, track } from "../public/figure.js";
import poses from "../public/poses.js";
import { G, airTime, pendulum, pushTime } from "../public/physics.js";
import { onField, posed, svg, warnings } from "../public/rig.js";
import scenes, { swing } from "../public/scenes.js";
import worker from "../src/index";
import { TRAITS } from "../src/training";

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
    const rows = (await env.DB.prepare("SELECT phase || unit AS k, COUNT(*) AS n FROM plan_items WHERE user_id = 1 GROUP BY 1").all<{ k: string; n: number }>()).results as { k: string; n: number }[];
    const counts = Object.fromEntries(rows.map((r) => [r.k, r.n]));
    expect(counts).toEqual({
      "1A": 9, "1B": 8, "1C": 8, "2A": 10, "2B": 9, "2C": 8, "3A": 10, "3B": 10, "3C": 8,
      "1C_home": 10, "2C_home": 10, "3C_home": 10, "1D": 11, "2D": 11, "3D": 11, "0warmup": 8, "0cooldown": 4,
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
    expect(images).toHaveLength(79);
    for (const image of images) {
      const name = image.replace(/\.svg$/, "");
      const res = await SELF.fetch(`https://app.test/img/${image}`);
      expect([image, res.status, res.headers.get("content-type")]).toEqual([image, 200, "image/svg+xml"]);
      const markers = (art: string) => art.split('class="num"').length - 1;
      expect([name, markers(await res.text())]).toEqual([name, 0]);
      // The app draws the large figure itself, with the numbered points in the technique view.
      const points = (focus as Record<string, unknown[]>)[name];
      const large = svg(name, (poses as Record<string, unknown>)[name], { focus: points, colours: onField("A") });
      expect([name, markers(large), /NaN|undefined/.test(large)]).toEqual([name, points.length, false]);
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

describe("moving figure", () => {
  const names = Object.keys(scenes) as (keyof typeof scenes)[];
  it("has a movement with a summary for every exercise, and a scene for every technique point", () => {
    expect([...names].sort()).toEqual(Object.keys(focus).sort());
    for (const name of names) {
      expect([name, scenes[name].lead.length > 20]).toEqual([name, true]);
      expect([name, repeats(name).cues.length]).toEqual([name, focus[name].length]);
    }
  });
  it("draws every scene in possible poses and repeats it without a jump", () => {
    for (const name of names) {
      const v = repeats(name);
      [v.whole, ...v.cues].forEach((s, i) => {
        warnings.length = 0;
        for (let k = 0; k <= 24; k++) expect(stage(v, s, (s.dur * k) / 24, 1)).not.toMatch(/NaN|undefined/);
        expect([name, i, warnings]).toEqual([name, i, []]);
        // A far arm or leg is there during the whole scene or not at all: nothing blinks.
        const limbs = new Set(Array.from({ length: 61 }, (_, k) => stage(v, { ...s, cue: null }, (s.dur * k) / 60, (s.dur * k) / 60).split('class="far"').length));
        expect([name, i, limbs.size]).toEqual([name, i, 1]);
        const bare = { ...s, cue: null }; // without the marker, which may change from wrong to right
        if (!s.cut) expect([name, i, stage(v, bare, s.dur, 1) === stage(v, bare, 0, 1)]).toEqual([name, i, true]);
      });
      expect([name, "cut" in v.whole]).toEqual([name, false]);
    }
  });
});

describe("physics of the fast exercises", () => {
  it("lets a jump leave the ground with the speed its height needs", () => {
    const high = 34, speed = G * airTime(high);
    expect(speed ** 2 / (2 * G)).toBeCloseTo(high);
    expect((2 * 43) / pushTime(high, 43)).toBeCloseTo(speed); // an even push from rest ends at twice its mean speed
  });
  it("moves the hip in the air by gravity alone", () => {
    const v = repeats("squat-jump-landung"), hip = (d: number) => (posed("jump", () => v.whole.view({ d, e: 0 }), v.whole.hide).joints as Record<string, number[]>).hip[1], k = 0.1;
    for (const [d, end] of [[2.2, 2], [2.5, 2], [2.8, 2], [3.2, 4], [3.5, 4], [3.8, 4]]) // on the way up, on the way down
      expect((hip(d - k) - 2 * hip(d) + hip(d + k)) / (k * airTime(hip(end) - hip(3))) ** 2 / G).toBeCloseTo(1);
  });
  it("brings the kettlebell back to where the swing began, without a stop between two swings", () => {
    const still = pendulum(() => [0, 0], { from: -120, length: 76, period: 2 * Math.PI * Math.sqrt(76 / G) * 1.0174, up: 0.4, hinge: 0.9, down: 0.4 });
    expect(Math.abs(still.left)).toBeLessThan(0.1); // a pendulum left alone, 30° to each side
    expect(still.at(0.5).arm).toBeCloseTo(-60, 0);
    expect(Math.abs(swing.left)).toBeLessThan(0.1);
    for (const end of [0.001, 0.999]) expect(Math.abs(swing.at(end).arm - swing.at(0).arm)).toBeLessThan(0.05); // it turns round at rest
    expect(swing.at(0.5).arm).toBeCloseTo(-13, 0); // chest height
  });
});

describe("joints", () => {
  it("never let a hand, foot, knee or elbow jump from one place to another", () => {
    const h = 1 / 60, metre = 0.009;
    for (const name of Object.keys(scenes) as (keyof typeof scenes)[]) {
      const v = repeats(name);
      [v.whole, ...v.cues].forEach((s, i) => {
        const at = (t: number) => posed(name, () => s.view({ d: track(s.d, t), e: track(s.e, t), w: (v.walks ?? 0) * t, err: s.err }), s.hide).joints as Record<string, number[]>;
        let [a, b] = [at(0), at(h)], worst = 0;
        for (let t = 2 * h; t <= s.dur; t += h) {
          const c = at(t);
          for (const j in c) if (a[j] && b[j]) worst = Math.max(worst, (Math.hypot(a[j][0] - 2 * b[j][0] + c[j][0], a[j][1] - 2 * b[j][1] + c[j][1]) / h) * metre);
          [a, b] = [b, c];
        }
        expect([name, i, worst < 8 ? "smooth" : `a joint changes its speed by ${worst.toFixed(1)} m/s at once`]).toEqual([name, i, "smooth"]); // a landing on stiff legs stays below 7
      });
    }
  });
});

describe("technique videos", () => {
  const get = (path: string, headers: Record<string, string> = {}) => SELF.fetch(`https://app.test${path}`, { headers });
  it("has a video file for every exercise", async () => {
    const images = (await env.DB.prepare("SELECT DISTINCT image FROM exercises").all<{ image: string }>()).results.map((r: { image: string }) => r.image.replace(/\.svg$/, ""));
    expect(Object.keys(scenes).sort()).toEqual(images.sort());
    for (const name of images) {
      const res = await get(`/video/${name}.mp4`);
      expect([name, res.status, res.headers.get("content-type"), res.headers.get("accept-ranges")]).toEqual([name, 200, "video/mp4", "bytes"]);
      expect((await res.arrayBuffer()).byteLength).toBeGreaterThan(50_000);
    }
  });
  it("links to no external video any more", async () => {
    expect(await env.DB.prepare("SELECT COUNT(*) AS n FROM exercises WHERE video_url IS NOT NULL").first("n")).toBe(0);
    const app = await (await get("/app.js")).text();
    expect(app).not.toMatch(/https?:\/\/|video_url/);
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

describe("exercise list", () => {
  it("returns every exercise, and each belongs to a muscle group", async () => {
    const { status, data } = await api("GET", "/api/exercises");
    expect([status, data.length]).toEqual([200, 79]);
    expect(Object.keys(data[0]).sort()).toEqual(["id", "image", "name", "step_kg"]);
    expect(data.map((e: { image: string }) => e.image.replace(/\.svg$/, "")).sort()).toEqual(Object.keys(muscles).sort());
    for (const [name, [group, trains]] of Object.entries(muscles as unknown as Record<string, [string, string]>)) expect([name, group in groups, trains.length > 3]).toEqual([name, true, true]);
    expect(new Set(Object.values(muscles as unknown as Record<string, [string, string]>).map(([group]) => group)).size).toBe(Object.keys(groups).length);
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
    expect(squat.image).toBe("lh-kniebeuge.svg");
    expect(squat).not.toHaveProperty("video_url");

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

  it("has the Tier-Zirkel as a training of its own that counts as unit C", async () => {
    await api("POST", "/api/week", { week: 8 });
    const s = (await api("POST", "/api/sessions", { unit: "D" })).data;
    expect(s).toMatchObject({ unit_name: "Tier-Zirkel", phase: 2 });
    expect(s.items.map((i: any) => i.label)).toEqual(["0a", "0b", "1", "2", "3a", "3b", "3c", "4a", "4b", "5", "6"]);
    expect(s.items.map((i: any) => i.sets_today)).toEqual([1, 1, 3, 2, 2, 2, 2, 2, 2, 2, 1]);
    const skill = s.items[2], game = s.items[10];
    await api("POST", `/api/sessions/${s.id}/log`, { plan_item_id: skill.id, status: "done", sets: [{ kg: null, reps: 10 }, { kg: null, reps: 5 }] });
    expect((await api("POST", `/api/sessions/${s.id}/log`, { plan_item_id: game.id, status: "done", reps: "7 + 3" })).data.items[10].log.reps).toBe("7 + 3"); // the score
    await api("POST", `/api/sessions/${s.id}/finish`);
    const end = (await api("GET", "/api/state")).data;
    expect(end.done_units).toContain("D");
    expect(end.suggested_unit).not.toBe("C");
    // "C zuhause" is still there, unchanged
    expect((await tool("get_plan", { phase: 2, unit: "C_home" })).value.map((i: any) => i.exercise_id)).toContain("ytw");
    await api("DELETE", `/api/sessions/${s.id}`);
  });

  it("shows the reduced sets in the plan of the current phase only", async () => {
    await api("POST", "/api/week", { week: 8 });
    const items = (await api("GET", "/api/plan")).data.items;
    const deadlift = (phase: number) => items.find((i: any) => i.phase === phase && i.exercise_id === "lh-kreuzheben");
    expect(deadlift(2)).toMatchObject({ sets: 4, sets_today: 3 });
    expect(deadlift(3)).not.toHaveProperty("sets_today");
  });

  it("shows what was done last time and reopens only the latest session", async () => {
    await api("POST", "/api/week", { week: 6 });
    const start = async () => (await api("POST", "/api/sessions", { unit: "C" })).data;
    const bench = (s: any) => s.items.find((i: any) => i.exercise_id === "bankdruecken");
    const a = await start();
    expect(bench(a).last).toBeNull();
    const logged = (await api("POST", `/api/sessions/${a.id}/log`, { plan_item_id: bench(a).id, status: "done", weight_kg: 16, reps: "8,8,7", rir: "2" })).data;
    expect(bench(logged).last).toBeNull(); // today is not "last time"
    await api("POST", `/api/sessions/${a.id}/finish`);

    const b = await start();
    expect(bench(b).last).toEqual({ date: a.date, weight_kg: 16, reps: "8,8,7", rir: "2", sets: null });
    expect((await api("POST", `/api/sessions/${a.id}/reopen`)).status).toBe(409); // b is active
    await api("POST", `/api/sessions/${b.id}/finish`);
    expect((await api("POST", `/api/sessions/${a.id}/reopen`)).status).toBe(409); // not the latest
    expect((await api("POST", `/api/sessions/${b.id}/reopen`)).data).toMatchObject({ id: b.id, status: "active", finished_at: null });
    expect((await api("GET", "/api/state")).data.active_session.id).toBe(b.id);
    expect((await api("POST", "/api/sessions/999999/reopen")).status).toBe(404);
    for (const s of [a, b]) await api("DELETE", `/api/sessions/${s.id}`);
  });

  it("rejects bad input", async () => {
    expect((await api("POST", "/api/week", { week: 13 })).status).toBe(400);
    expect((await api("POST", "/api/sessions", { unit: "Z" })).status).toBe(400);
    expect((await api("GET", "/api/nope")).status).toBe(404);
  });
});

describe("offline", () => {
  const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Vienna" }).format(new Date());
  const daysAgo = (n: number) => new Date(Date.parse(today()) - n * 86400_000).toISOString().slice(0, 10);
  const server = async () => ({ state: (await api("GET", "/api/state")).data, plan: (await api("GET", "/api/plan")).data, exercises: [] as unknown[] });

  it("has an up-to-date file list in the service worker (npm run sw)", async () => {
    const sw = await (await SELF.fetch("https://app.test/sw.js")).text();
    expect(sw).toBe(env.TEST_SW);
    for (const file of JSON.parse(/const FILES = (.*);/.exec(sw)![1])) expect([file, (await SELF.fetch("https://app.test" + file, { redirect: "manual" })).status]).toEqual([file, 200]);
  });

  it("shows without a connection what the server will answer later", async () => {
    await env.DB.batch(["logs", "sessions"].map((t) => env.DB.prepare(`DELETE FROM ${t}`)));
    const queue: any[] = [], base = await server(), date = today();
    const same = async () => {
      const mine = combine(base, queue, date), theirs = await server();
      // Only the server knows these.
      for (const { state } of [mine, theirs]) {
        state.done_units.sort();
        for (const s of [state.active_session, ...state.recent_sessions].filter(Boolean)) { s.id = 0; delete s.started_at; delete s.finished_at; delete s.note; delete s.user_id; }
        for (const it of state.active_session?.items ?? []) if (it.log) for (const k of ["id", "session_id", "plan_item_id", "created_at", "exercise_name"]) delete it.log[k];
      }
      expect(mine.state).toEqual(theirs.state);
      expect(mine.plan.items).toEqual(theirs.plan.items);
    };
    queue.push({ type: "week", week: 8, date });
    await api("POST", "/api/week", { week: 8, date });
    await same();
    for (const unit of ["A", "C_home", "B"]) {
      queue.push({ type: "start", session: unit, unit, week: 8, date });
      const { id, items } = (await api("POST", "/api/sessions", { unit, week: 8, date })).data;
      await same();
      const entries = [{ status: "done", weight_kg: 41.5, reps: "6,6", rir: "" }, { status: "skipped" }, { status: "done", weight_kg: null, reps: "", rir: "2" }].map((e, i) => ({ plan_item_id: items[i].id, ...e }));
      for (const entry of [...entries, { ...entries[1], status: "done", weight_kg: 7, reps: "", rir: "", note: "x" },
        { ...entries[1], status: "open" }, { ...entries[0], status: "skipped" }, entries[0]]) {
        queue.push({ type: "log", session: unit, entry });
        await api("POST", `/api/sessions/${id}/log`, entry);
        await same();
      }
      if (unit === "A") { // finished, reopened, corrected
        await api("POST", `/api/sessions/${id}/finish`);
        queue.push({ type: "finish", session: unit });
        await same();
        queue.push({ type: "reopen", session: unit, detail: combine(base, queue, date).finished[unit] });
        await api("POST", `/api/sessions/${id}/reopen`);
        await same();
        const entry = { ...entries[0], weight_kg: 43 };
        queue.push({ type: "log", session: unit, entry });
        await api("POST", `/api/sessions/${id}/log`, entry);
        await same();
      }
      const end = unit === "C_home" ? "delete" : "finish";
      queue.push({ type: end, session: unit });
      await (end === "finish" ? api("POST", `/api/sessions/${id}/finish`) : api("DELETE", `/api/sessions/${id}`));
      await same();
    }
  });

  it("files a training under the day and week it was done, and only once", async () => {
    const other = (await api("POST", "/api/sessions", { unit: "B" })).data;
    const start = { unit: "A", date: daysAgo(3), week: 5, at: daysAgo(3) + "T17:00:00.000Z" };
    const s = (await api("POST", "/api/sessions", start)).data;
    expect(s).toMatchObject({ date: start.date, week: 5, phase: 2, unit: "A", started_at: start.at });
    expect(s.id).not.toBe(other.id);
    expect((await api("POST", "/api/sessions", start)).data.id).toBe(s.id);
    expect((await api("POST", `/api/sessions/${s.id}/finish`, { at: daysAgo(3) + "T18:00:00.000Z" })).data.finished_at).toBe(daysAgo(3) + "T18:00:00.000Z");
    // a phone whose clock is wrong
    const early = (await api("POST", "/api/sessions", { unit: "C", date: "2999-01-01", week: 5, at: "2999-01-01T00:00:00Z" })).data;
    expect([early.date, early.started_at < "2999"]).toEqual([today(), true]);
    expect((await api("POST", "/api/sessions", { ...start, unit: "C_home", week: 13 })).status).toBe(400);
    await api("POST", "/api/week", { week: 3, date: daysAgo(7) });
    expect((await api("GET", "/api/state")).data.week).toBe(4);
    for (const id of [other.id, s.id, early.id]) await api("DELETE", `/api/sessions/${id}`);
  });

  it("refuses entries that somebody else made on the same phone", async () => {
    const send = (id: string) => SELF.fetch("https://app.test/api/week", { method: "POST", headers: { "x-user-id": id }, body: JSON.stringify({ week: 4 }) });
    expect([(await send("2")).status, (await send("1")).status]).toEqual([412, 200]);
  });
});

describe("auth", () => {
  const ctx = {} as ExecutionContext;
  it("refuses app and API until Access is configured", async () => {
    const res = await worker.fetch(new Request("https://app.test/api/state"), { ...env, DEV_OPEN: undefined });
    expect(res.status).toBe(503);
  });
  it("requires a valid Access token when configured", async () => {
    const locked = { ...env, DEV_OPEN: undefined, ACCESS_TEAM_DOMAIN: "team.cloudflareaccess.com", ACCESS_AUD: "aud", OWNER_EMAIL: "owner@example.com" };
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

    const ex = await tool("upsert_exercise", { id: "face-pull", name: "Face Pull", step_kg: 2.5 });
    expect(ex.value).toMatchObject({ id: "face-pull", name: "Face Pull", step_kg: 2.5 });
    expect((await tool("upsert_exercise", { id: "x y", name: "bad" })).isError).toBe(true);
    expect((await tool("upsert_exercise", { id: "face-pull", image: "kh-rudern.svg" })).value).toMatchObject({ name: "Face Pull", image: "kh-rudern.svg", step_kg: 2.5 });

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

describe("rules", () => {
  const plan = { ...ORIGINAL, pace: "sessions", phases: [{ name: "x", weeks: 2 }, { name: "y", weeks: 1 }], special_weeks: [{ week: 2, sets: 0.5 }],
    units: [{ id: "A", name: "Einheit A", day: 0 }, { id: "B", name: "Einheit B" }, { id: "C", name: "Einheit C", optional: true }, { id: "B_home", name: "B zuhause", instead_of: "B" }] };
  const done = (date: string, unit: string, week: number) => ({ date, unit, week, status: "done" });
  const at = (date: string, sessions: ReturnType<typeof done>[]) => position(plan, { start_date: "2026-11-02", anchor: { week: 1, date: "2026-11-04" } }, date, sessions);

  it("lets a plan wait until all required units of a week are done", () => {
    const a = done("2026-11-04", "A", 1), b = done("2026-11-12", "B_home", 1);
    expect(at("2026-11-08", [a])).toMatchObject({ week: 1, done_units: ["A"], suggested_unit: "B" });
    expect(at("2026-11-11", [a])).toMatchObject({ week: 1, done_units: ["A"], suggested_unit: "B" }); // the next calendar week, still week 1
    expect(at("2026-11-12", [a, b])).toMatchObject({ week: 1, suggested_unit: "A" }); // not before Monday
    expect(at("2026-11-16", [a, b])).toMatchObject({ week: 2, phase: 1, done_units: [], suggested_unit: "A" });
    expect(at("2026-12-28", [a, b]).week).toBe(2); // a break costs nothing
    const all = [a, b, done("2026-11-16", "A", 2), done("2026-11-17", "B", 2), done("2026-11-23", "A", 3), done("2026-11-24", "B", 3)];
    expect(at("2026-11-23", all.slice(0, 4))).toMatchObject({ week: 3, phase: 2, block_finished: false });
    expect(at("2026-11-30", all)).toMatchObject({ week: 3, block_finished: true });
    // The phone goes on from where the server was, and gets to the same place.
    const server = at("2026-11-11", [a]);
    expect(position(plan, server as never, "2026-11-23", all.slice(0, 4))).toEqual(at("2026-11-23", all.slice(0, 4)));
  });
  it("cuts sets only in special weeks", () => {
    expect([1, 2].map((w) => setsToday(plan, 4, w))).toEqual([4, 2]);
    expect([setsToday(plan, 1, 2), setsToday(plan, null, 2)]).toEqual([1, null]);
  });
  it("reads reps as the app and as a card writes them", () => {
    expect(["10,10,8", "3 × 10", "2 x 40 s / Seite", "2 × 30 m / Seite", "10 / Seite", "10", "Hallo", "8 je Buchstabe", "", null].map((r) => parseReps(r)))
      .toEqual([[10, 10, 8], [10, 10, 10], [40, 40], [30, 30], [10], [10], null, null, null, null]);
  });
  it("sums up sets", () => {
    expect(summarise([{ kg: 60, reps: 8, rir: 3 }, { kg: 62.5, reps: 8 }, { kg: 62.5, reps: 7, rir: 0 }])).toEqual({ weight_kg: 62.5, reps: "8,8,7", rir: "0" });
    expect(summarise([{ kg: 60, reps: 8 }, { kg: 55, reps: 8 }])).toEqual({ weight_kg: 60, reps: "8,8", rir: null });
    expect(summarise([{ kg: null, reps: 30 }])).toEqual({ weight_kg: null, reps: "30", rir: null });
  });
});

describe("plans", () => {
  const wipe = () => env.DB.batch(["DELETE FROM logs", "DELETE FROM sessions", "DELETE FROM state"].map((sql) => env.DB.prepare(sql)));
  const row = (phase: number, unit: string, exercise_id: string, sets: number, reps: string, more = {}) => ({ phase, unit, exercise_id, sets, reps, rest: "90s", rir: "2", ...more });
  const draft = {
    name: "Kraft", phases: [{ name: "Aufbau", weeks: 2 }, { name: "Schwer", weeks: 2 }], units: [{ id: "A", day: 1 }, { id: "B" }, { id: "C", optional: true }], special_weeks: [{ week: 4, sets: 0.5 }],
    items: [1, 2].flatMap((p) => [row(p, "A", "lh-kniebeuge", 4, p === 1 ? "10" : "3-5", { target_min: 60, target_max: 80 }), row(p, "A", "bankdruecken", 4, "6-8", { target_min: 16, target_max: 20, per_hand: 1 }),
      row(p, "B", "lh-kreuzheben", 3, "5"), row(p, "B", "kh-rudern", 4, "8/Seite"), row(p, "C", "liegestuetz", 3, "8–12")]),
  };
  const activeItems = () => env.DB.prepare("SELECT COUNT(*) AS n FROM plan_items i JOIN plans p ON p.id = i.plan_id WHERE p.user_id = 1 AND p.status = 'active'").first<number>("n");
  beforeAll(wipe);

  it("knows what every exercise trains", () => {
    expect(Object.keys(TRAITS).sort()).toEqual(Object.keys(muscles).sort());
  });

  it("gives everything for planning in one answer", async () => {
    await tool("set_week", { week: 6 });
    await tool("log_session", { date: "2026-12-15", unit: "A", week: 6, entries: [{ label: "1", weight_kg: 60, reps: "4 × 10" }, { label: "6", status: "skipped" }] });
    await tool("update_profile", { goal: "Kraft", days_per_week: 2, equipment: ["barbell"] });
    expect((await tool("update_profile", { equipment: ["sofa"] })).isError).toBe(true);
    expect((await tool("update_profile", { goal: null })).value).toEqual({ days_per_week: 2, equipment: ["barbell"] });
    const { value } = await tool("get_training_context", { weeks: 26 });
    expect(value.profile_missing).toContain("goal");
    expect(value.active_plan).toMatchObject({ week: 6, phase: 2, pace: "calendar" });
    expect(value.active_plan.planned_sets_per_muscle_per_week.quads).toBeGreaterThan(5);
    expect(value.exercises.find((e: any) => e.id === "lh-kniebeuge")).toMatchObject({ pattern: "squat", muscles: { quads: 1, glutes: 0.5 } });
    expect(value.trained.weeks[0]).toMatchObject({ monday: "2026-12-14", units: ["A"], sets_per_muscle: { quads: 4, glutes: 2 } });
    expect(value.trained.skipped).toEqual([{ exercise_id: "seitstuetz", done: 0, skipped: 1 }]);
    expect(value.trained.lifts).toMatchObject([{ exercise_id: "lh-kniebeuge", last: { weight_kg: 60, reps: "10,10,10,10" }, estimated_1rm: [80] }]);
    expect(value.trained.entries_with_reserve_noted).toBe("0 of 1");
  });

  it("checks a draft without storing it, and says where it is wrong", async () => {
    const before = await env.DB.prepare("SELECT COUNT(*) AS n FROM plans").first("n");
    const { value } = await tool("check_plan", { draft });
    expect(value.phases[0]).toMatchObject({ weeks: [1, 2], sets_per_muscle_per_week: { quads: 5.5, chest: 4 } });
    const said = value.findings.join("\n");
    for (const text of ["no vertical pull", "reps drop from 10 to 3–5 at once", "bankdruecken needs dumbbells, bench", "phase 1: only 4 sets a week for chest"]) expect(said).toContain(text);
    expect(value.start_weights.items[0]).toMatchObject({ exercise_id: "lh-kniebeuge", weight_that_fits: 55 });
    const wrong = async (change: object) => (await tool("check_plan", { draft: { ...draft, ...change } })).value;
    expect(await wrong({ items: draft.items.filter((i) => i.unit !== "B") })).toContain("unit B has no exercises in phase 1");
    expect(await wrong({ items: [...draft.items, row(1, "A", "none", 3, "8")] })).toContain("unknown exercise_id none");
    expect(await wrong({ units: [{ id: "A", optional: true }] })).toContain("at least one unit must be required");
    expect(await wrong({ items: [...draft.items, row(1, "A", "dead-bug", 3, "8", { label: "1" })] })).toContain("label 1 appears twice");
    expect(await env.DB.prepare("SELECT COUNT(*) AS n FROM plans").first("n")).toBe(before);
  });

  it("switches plans and keeps the history", async () => {
    const original = await activeItems(), first = (await tool("get_training_context")).value.active_plan.id;
    const { value: made } = await tool("create_plan", draft);
    expect([made.status, made.items, await activeItems()]).toEqual(["draft", 10, original]); // the app still shows the old one
    const items = (await tool("get_plan", { plan_id: made.plan_id, phase: 1, unit: "A" })).value;
    expect(items.map((i: any) => [i.label, i.reps, i.rest, i.target])).toEqual([["1", "10", "90 s", "60–80 kg"], ["2", "6–8", "90 s", "2 × 16–20 kg"]]);
    expect((await tool("get_plan", { plan_id: made.plan_id, phase: 0, unit: "warmup" })).value).toHaveLength(8);
    expect((await tool("add_plan_item", { plan_id: made.plan_id, phase: 1, unit: "C", exercise_id: "dead-bug", sets: 2, reps: "8" })).value.label).toBe("2");
    expect((await tool("log_session", { plan_id: made.plan_id, date: "2026-12-15", unit: "A", week: 1, entries: [] })).isError).toBe(true);

    const running = (await api("POST", "/api/sessions", { unit: "A" })).data;
    expect((await tool("activate_plan", { plan_id: made.plan_id })).value).toContain("still running");
    await api("DELETE", `/api/sessions/${running.id}`);
    expect((await tool("activate_plan", { plan_id: made.plan_id })).value).toMatchObject({ activated: made.plan_id, archived: first, week: 1, phase: 1 });
    expect((await tool("delete_plan", { plan_id: made.plan_id })).isError).toBe(true);

    const st = (await api("GET", "/api/state")).data;
    expect(st).toMatchObject({ week: 1, done_units: [], units: [{ id: "A", name: "Einheit A" }, { id: "B" }, { id: "C" }], structure: { id: made.plan_id, name: "Kraft", pace: "sessions" } });
    expect((await api("POST", "/api/week", { week: 5 })).status).toBe(400);
    // the past session still shows the exercises of its own plan
    const old = (await api("GET", `/api/sessions/${st.recent_sessions[0].id}`)).data;
    expect([old.plan_id, old.items.find((i: any) => i.exercise_id === "lh-kniebeuge").log.weight_kg]).toEqual([first, 60]);
    // a phone that was offline sends a training and a week of the old plan
    const late = (await api("POST", "/api/sessions", { unit: "C_home", week: 12, plan: first, date: st.today })).data;
    expect(late).toMatchObject({ plan_id: first, phase: 3, unit_name: "Einheit C zuhause" });
    expect((await api("POST", "/api/week", { week: 12, plan: first })).status).toBe(409);
    await api("DELETE", `/api/sessions/${late.id}`);
  });

  it("works the same without a connection in a plan that waits", async () => {
    const date = (await api("GET", "/api/state")).data.today, base = { state: (await api("GET", "/api/state")).data, plan: (await api("GET", "/api/plan")).data, exercises: [] };
    const plan = base.state.structure.id, queue: any[] = [], later = new Date(Date.parse(date) + 7 * 86400_000).toISOString().slice(0, 10);
    for (const unit of ["A", "B"]) queue.push({ type: "start", session: unit, unit, week: 1, plan, date }, { type: "finish", session: unit });
    expect(combine(base, queue, date).state).toMatchObject({ week: 1, done_units: expect.arrayContaining(["A", "B"]) });
    expect(combine(base, queue, later).state).toMatchObject({ week: 2, done_units: [], suggested_unit: expect.any(String) });
    expect(combine(base, queue.slice(0, 2), later).state).toMatchObject({ week: 1, done_units: ["A"], suggested_unit: "B" });
  });

  it("stores every set on its own", async () => {
    const s = (await api("POST", "/api/sessions", { unit: "A" })).data, squat = s.items[0];
    const log = (body: object) => api("POST", `/api/sessions/${s.id}/log`, { plan_item_id: squat.id, status: "done", ...body });
    const sets = [{ kg: 60, reps: 10, rir: 3 }, { kg: 62.5, reps: 10, rir: null }, { kg: 62.5, reps: 9, rir: 1 }];
    expect((await log({ sets })).data.items[0]).toMatchObject({ current_weight: 62.5, log: { weight_kg: 62.5, reps: "10,10,9", rir: "1", sets } });
    for (const bad of [{ sets: "x" }, { sets: [{ kg: 60 }] }, { sets: [{ reps: 5, rir: 11 }] }, { sets: [null] }]) expect((await log(bad)).status).toBe(400);
    await api("DELETE", `/api/sessions/${s.id}`);
    await tool("log_session", { date: s.date, unit: "A", entries: [{ label: "1", sets: [{ weight_kg: 60, reps: 10, rir: 2 }] }, { label: "2", weight_kg: 16, reps: "4 × 8 / Seite" }] });
    expect((await tool("get_history", { limit: 2 })).value).toMatchObject([{ reps: "10", rir: "2", sets: [{ kg: 60, reps: 10, rir: 2 }] }, { reps: "8,8,8,8", sets: null }]);
  });

  it("still shows a removed exercise in the past", async () => {
    const { recent_sessions: [last] } = (await api("GET", "/api/state")).data, detail = async () => (await api("GET", `/api/sessions/${last.id}`)).data.items;
    const bench = (await detail())[1];
    await tool("remove_plan_item", { id: bench.id });
    const now = await detail();
    expect(now.map((i: any) => i.exercise_id)).toEqual(["lh-kniebeuge", "bankdruecken"]);
    expect(now[1]).toMatchObject({ removed: true, per_hand: 1, name: "KH-Bankdrücken", log: { weight_kg: 16 } });
  });

  it("adds the Tier-Zirkel to a 12-week plan that already has a unit D of its own (migration 0009)", async () => {
    const add = async () => { for (const sql of env.TEST_MIGRATIONS.find((m: { name: string }) => m.name.startsWith("0009"))!.queries) await env.DB.prepare(sql).run(); };
    const own = { ...ORIGINAL, units: [...ORIGINAL.units.filter((u) => u.id !== "D"), { id: "D", name: "Rudern & Kurzhanteln", day: null, optional: true }] };
    const id = (await env.DB.prepare("INSERT INTO plans (user_id, status, structure, created_at) VALUES (1, 'archived', ?, '')").bind(JSON.stringify(own)).run()).meta.last_row_id;
    const others = async () => (await env.DB.prepare("SELECT id, structure, (SELECT COUNT(*) FROM plan_items i WHERE i.plan_id = p.id) AS n FROM plans p WHERE id <> ? ORDER BY id").bind(id).all()).results;
    const before = await others();
    await add();
    await add(); // a second time changes nothing
    const units = JSON.parse((await env.DB.prepare("SELECT structure FROM plans WHERE id = ?").bind(id).first<string>("structure"))!).units;
    expect(units).toEqual([...own.units, { id: "E", name: "Tier-Zirkel", day: 6, instead_of: "C", own_warmup: true }]);
    expect((await env.DB.prepare("SELECT phase, unit, COUNT(*) AS n FROM plan_items WHERE plan_id = ? AND user_id = 1 GROUP BY phase, unit").bind(id).all()).results).toEqual([1, 2, 3].map((phase) => ({ phase, unit: "E", n: 11 })));
    expect(await others()).toEqual(before);
    await env.DB.batch(["DELETE FROM plan_items WHERE plan_id = ?", "DELETE FROM plans WHERE id = ?"].map((sql) => env.DB.prepare(sql).bind(id)));
  });

  it("goes back to an archived plan and deletes drafts", async () => {
    const plans = (await tool("get_training_context")).value.plans, first = plans.at(-1).id, current = plans.find((p: any) => p.status === "active").id;
    expect((await tool("activate_plan", { plan_id: first, week: 8 })).value).toMatchObject({ week: 8, phase: 2 });
    const { value: made } = await tool("create_plan", draft);
    expect((await tool("delete_plan", { plan_id: made.plan_id })).value).toEqual({ deleted: made.plan_id });
    expect(await env.DB.prepare("SELECT COUNT(*) AS n FROM plan_items WHERE plan_id = ?").bind(made.plan_id).first("n")).toBe(0);
    expect((await tool("delete_plan", { plan_id: current })).isError).toBe(true); // archived
  });

  it("counts an exercise added through MCP by its traits", async () => {
    const traits = { pattern: "pull_horizontal", equipment: ["band"], muscles: { back: 1, biceps: 0.5 } };
    expect((await tool("upsert_exercise", { id: "band-row", name: "Rudern mit Band", traits })).value.traits).toEqual(traits);
    expect((await tool("upsert_exercise", { id: "band-row", step_kg: 1 })).value.traits).toEqual(traits);
    expect((await tool("upsert_exercise", { id: "band-row", traits: { pattern: "pull_horizontal", muscles: { ears: 1 } } })).isError).toBe(true);
    await env.DB.prepare("DELETE FROM exercises WHERE id = 'band-row'").run();
    await wipe();
  });
});

describe("users", () => {
  const team = "users.cloudflareaccess.com";
  const locked = { ...env, DEV_OPEN: undefined, ACCESS_TEAM_DOMAIN: team, ACCESS_AUD: "aud", OWNER_EMAIL: "Owner@example.com" };
  const b64 = (data: string | ArrayBuffer) => btoa(String.fromCharCode(...(typeof data === "string" ? new TextEncoder().encode(data) : new Uint8Array(data)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  let keys: CryptoKeyPair;
  const login = async (claims: object) => {
    const head = b64(JSON.stringify({ alg: "RS256", kid: "k1" })) + "." + b64(JSON.stringify({ aud: ["aud"], iss: `https://${team}`, exp: Date.now() / 1000 + 60, ...claims }));
    return head + "." + b64(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", keys.privateKey, new TextEncoder().encode(head)));
  };
  const as = (email: string) => async (method: string, path: string, body?: unknown, using: object = locked) => {
    const res = await worker.fetch(new Request("https://app.test" + path, { method, headers: { "Cf-Access-Jwt-Assertion": await login({ email }) }, body: body ? JSON.stringify(body) : undefined }), using as typeof env);
    const text = await res.text();
    return { status: res.status, data: text.startsWith("{") ? JSON.parse(text) : text } as { status: number; data: any };
  };
  const owner = as("owner@example.com"), anna = as("Anna@example.com"), ben = as("ben@example.com");

  beforeAll(async () => {
    keys = (await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"])) as CryptoKeyPair;
    const jwk = { ...((await crypto.subtle.exportKey("jwk", keys.publicKey)) as JsonWebKey), kid: "k1" };
    vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
      expect(String(url)).toBe(`https://${team}/cdn-cgi/access/certs`);
      return Response.json({ keys: [jwk] });
    });
    await env.DB.batch(["logs", "sessions", "state"].map((t) => env.DB.prepare(`DELETE FROM ${t}`)));
  });
  afterAll(() => vi.restoreAllMocks());

  it("gives the owner the plan that MCP edits, and refuses logins without an owner or an e-mail", async () => {
    await tool("log_session", { date: "2026-12-15", unit: "A", week: 7, entries: [{ label: "1", weight_kg: 61 }] });
    const st = (await owner("GET", "/api/state")).data;
    expect(st.account).toEqual({ id: 1, email: "owner@example.com", demo: false });
    expect(st.recent_sessions).toHaveLength(1);
    expect((await owner("GET", "/api/state", undefined, { ...locked, OWNER_EMAIL: undefined })).status).toBe(503);
    const service = new Request("https://app.test/api/state", { headers: { "Cf-Access-Jwt-Assertion": await login({ common_name: "bot", sub: "" }) } });
    expect((await worker.fetch(service, locked)).status).toBe(401);
  });

  it("gives a friend the original plan once, even when the first requests arrive together", async () => {
    const mine = (await tool("get_plan", { phase: 1, unit: "C" })).value;
    await tool("update_plan_item", { id: mine[0].id, target: "privat" });
    const [st, plan] = await Promise.all([anna("GET", "/api/state"), anna("GET", "/api/plan")]);
    expect(st.data.recent_sessions).toEqual([]);
    expect(plan.data.items).toHaveLength(155);
    expect(plan.data.items.filter((i: any) => i.current_weight !== null)).toEqual([]);
    expect(JSON.stringify(plan.data)).not.toContain("privat");
    expect((await anna("GET", "/api/plan")).data.items.map((i: any) => i.id)).toEqual(plan.data.items.map((i: any) => i.id));
    expect(await env.DB.prepare("SELECT COUNT(*) AS n FROM users").first("n")).toBe(2);
    await tool("update_plan_item", { id: mine[0].id, target: mine[0].target });
  });

  it("keeps weeks, sessions and weights apart", async () => {
    await owner("POST", "/api/week", { week: 9 });
    await anna("POST", "/api/week", { week: 2 });
    const a = (await anna("POST", "/api/sessions", { unit: "A" })).data;
    const b = (await ben("POST", "/api/sessions", { unit: "B" })).data;
    expect(b.id).not.toBe(a.id);
    await anna("POST", `/api/sessions/${a.id}/log`, { plan_item_id: a.items[0].id, status: "done", weight_kg: 12 });

    // knowing the id of somebody else's session or plan item gets you nowhere
    for (const [who, own] of [[ben, b], [owner, null]] as const) {
      expect((await who("GET", `/api/sessions/${a.id}`)).status).toBe(404);
      expect((await who("POST", `/api/sessions/${a.id}/log`, { plan_item_id: a.items[0].id, status: "open" })).status).toBe(404);
      expect((await who("POST", `/api/sessions/${a.id}/finish`)).status).toBe(404);
      expect((await who("POST", `/api/sessions/${a.id}/reopen`)).status).toBe(404);
      await who("DELETE", `/api/sessions/${a.id}`);
      if (own) expect((await who("POST", `/api/sessions/${own.id}/log`, { plan_item_id: a.items[0].id, status: "done" })).status).toBe(400);
    }
    expect((await tool("update_plan_item", { id: a.items[0].id, sets: 9 })).isError).toBe(true);
    expect((await tool("remove_plan_item", { id: a.items[0].id })).isError).toBe(true);
    await tool("delete_session", { session_id: a.id });

    const annas = (await anna("GET", "/api/state")).data, bens = (await ben("GET", "/api/state")).data, owners = (await owner("GET", "/api/state")).data;
    expect([annas.week, bens.week, owners.week]).toEqual([2, 1, 9]);
    expect(annas.active_session.items[0]).toMatchObject({ current_weight: 12, sets: a.items[0].sets, log: { weight_kg: 12 } });
    expect(bens.active_session.id).toBe(b.id);
    expect(owners.active_session).toBeNull();
    const weights = async (who: typeof ben) => (await who("GET", "/api/plan")).data.items.map((i: any) => i.current_weight).filter((w: unknown) => w !== null);
    expect(await weights(ben)).toEqual([]);
    expect(new Set(await weights(owner))).toEqual(new Set([61]));

    // MCP sees the owner only, also when date and unit are the same
    await anna("POST", `/api/sessions/${a.id}/finish`);
    await tool("log_session", { date: a.date, unit: "A", entries: [] });
    expect((await anna("GET", `/api/sessions/${a.id}`)).data.status).toBe("done");
    expect((await tool("get_history")).value.map((h: any) => h.weight_kg)).toEqual([61]);
  });
});

describe("demo", () => {
  const demo = { ...env, DEV_OPEN: undefined, MCP_TOKEN: undefined, DEMO: "1" };
  const visit = async (method: string, path: string, body?: unknown) => (await worker.fetch(new Request("https://demo.test" + path, { method, body: body ? JSON.stringify(body) : undefined }), demo)).json() as Promise<any>;
  const days = async (dates: string[]) => {
    const seen = [];
    for (const day of dates) {
      vi.setSystemTime(new Date(day + "T10:00:00Z"));
      seen.push(await visit("GET", "/api/state"));
    }
    return seen;
  };
  beforeAll(() => { vi.useFakeTimers({ toFake: ["Date"] }); });
  afterAll(() => vi.useRealTimers());

  it("is open, shows sample training up to yesterday and has no MCP", async () => {
    const [mon, sun] = await days(["2027-01-04", "2027-01-10"]);
    expect(mon).toMatchObject({ week: 6, phase: 2, done_units: [], active_session: null, account: { email: null, demo: true } });
    expect(mon.recent_sessions).toHaveLength(8);
    expect(sun).toMatchObject({ week: 6, done_units: ["A", "B"], suggested_unit: "C" });
    for (const s of sun.recent_sessions) expect([s.status, s.date < "2027-01-10", s.done > 5]).toEqual(["done", true, true]);
    const { items } = await visit("GET", "/api/plan");
    for (const i of items.filter((i: any) => i.current_weight !== null)) expect([i.name, i.current_weight >= 0 && i.current_weight <= 200]).toEqual([i.name, true]);
    expect(items.find((i: any) => i.phase === 2 && i.exercise_id === "lh-kniebeuge").current_weight).toBeGreaterThanOrEqual(40);
    expect((await worker.fetch(new Request("https://demo.test/mcp/undefined", { method: "POST", body: "{}" }), demo)).status).toBe(404);
  });

  it("keeps what visitors do for the day and forgets it the next", async () => {
    await days(["2027-01-11"]);
    const s = await visit("POST", "/api/sessions", { unit: "A" });
    await visit("POST", `/api/sessions/${s.id}/log`, { plan_item_id: s.items[0].id, status: "done", reps: "Hallo" });
    await visit("POST", "/api/week", { week: 11 });
    const [same, next] = await days(["2027-01-11", "2027-01-12"]);
    expect([same.week, same.active_session.id]).toEqual([11, s.id]);
    expect([next.week, next.active_session]).toEqual([6, null]);
    expect(await env.DB.prepare("SELECT COUNT(*) AS n FROM logs WHERE reps = 'Hallo'").first("n")).toBe(0);
    // two first requests at the same time
    vi.setSystemTime(new Date("2027-01-13T10:00:00Z"));
    const [a, b] = await Promise.all([visit("GET", "/api/state"), visit("GET", "/api/state")]);
    expect(a).toEqual(b);
  });
});
