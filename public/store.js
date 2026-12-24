// What the phone keeps: the last answer of the server ("base") and everything done since that has not reached the server yet
// ("queue"). The screen always shows both together, so the app works the same with and without a connection.
import { ORIGINAL, phaseOf, position, setsToday, startFor, unitName } from "./rules.js";

// ---------- base + queue = what is on screen ----------

/** Phases, units and special weeks of the active plan. An older version of the app has stored none. */
export const structureOf = (state) => state.structure ?? ORIGINAL;
/** Work out week, phase, what is done and what is next for this day, the way the server does. */
function locate(state, date) {
  const p = structureOf(state), mine = state.recent_sessions.filter((s) => s.plan_id === p.id); // enough for the current week
  Object.assign(state, position(p, state, date, mine));
}

/** Do one queued change to a copy of the server's data, the way the server will do it. */
export function applyChange(data, c) {
  const { state, plan } = data, finished = (data.finished ??= {}); // sessions finished on this phone, to look at or reopen offline
  const active = state.active_session?.id === c.session ? state.active_session : null;
  const recent = state.recent_sessions.find((s) => s.id === c.session);
  if (c.type === "week") {
    Object.assign(state, { start_date: startFor(c.week, c.date), anchor: { week: c.week, date: c.date, since: c.date } });
    locate(state, c.date);
  }
  else if (c.type === "start") {
    const { week, date, unit } = c, p = structureOf(state), phase = phaseOf(p, week), plan_id = c.plan ?? p.id;
    state.active_session = { id: c.session, plan_id, date, week, phase, unit, status: "active", started_at: c.at, finished_at: null, unit_name: unitName(p, unit),
      items: plan.items.filter((it) => it.phase === phase && it.unit === unit).map((it) => ({ ...it, sets_today: setsToday(p, it.sets, week), log: null })) };
    state.recent_sessions = [{ id: c.session, plan_id, date, week, unit, status: "active", done: 0, skipped: 0 }, ...state.recent_sessions].slice(0, 8);
  } else if (c.type === "log" && active) logEntry(plan, active, recent, c.entry);
  else if (c.type === "finish") {
    if (recent) recent.status = "done";
    if (active) {
      finished[c.session] = { ...active, status: "done", finished_at: c.at };
      state.active_session = null;
    }
  } else if (c.type === "reopen") {
    if (recent) recent.status = "active";
    state.active_session = { ...c.detail, id: c.session, status: "active", finished_at: null };
    delete finished[c.session];
  } else if (c.type === "delete") {
    state.recent_sessions = state.recent_sessions.filter((s) => s !== recent);
    if (active) state.active_session = null;
    delete finished[c.session];
  }
}
/** Status "open" removes the entry again. */
function logEntry(plan, active, recent, { plan_item_id, status, weight_kg = null, reps, rir, sets, note }) {
  const item = active.items.find((it) => it.id === plan_item_id), done = status === "done";
  if (!item) return;
  if (recent && item.log) recent[item.log.status]--;
  if (recent && status !== "open") recent[status]++;
  item.log = status === "open" ? null : { status, exercise_id: item.exercise_id, exercise_name: item.name, weight_kg: done ? weight_kg : null,
    reps: (done && reps) || null, rir: (done && rir) || null, sets: (done && sets) || null, note: note || null };
  // In the plan this is now the last time. In the session itself, "last" stays what was done before it: that is also what comes back if the entry is undone.
  const last = done ? { date: active.date, weight_kg, reps: item.log.reps, rir: item.log.rir, sets: item.log.sets } : item.last;
  const weight = item.log?.weight_kg ?? item.last?.weight_kg ?? null, isNew = (item.log?.weight_kg ?? null) !== null;
  for (const it of [...plan.items, ...active.items]) {
    if (it.exercise_id !== item.exercise_id) continue;
    if (!active.items.includes(it) && (it.last?.date ?? "") <= active.date) it.last = last;
    const by = it.current_weight_date ?? "";
    if (isNew ? by <= active.date : by === active.date) Object.assign(it, { current_weight: weight, current_weight_date: isNew ? active.date : weight === null ? null : item.last.date });
  }
}

/** The data as of this day, with the queue applied. A new day needs no server: week and suggestion follow from the date. */
export function combine(base, queue, date) {
  const data = structuredClone(base), { state } = data;
  // An aborted training leaves no trace, not even in the last weights.
  const aborted = new Set(queue.filter((c) => c.type === "delete").map((c) => c.session));
  for (const c of queue) if (c.type === "delete" || !aborted.has(c.session)) applyChange(data, c);
  state.today = date;
  locate(state, date);
  for (const it of data.plan.items) {
    if (it.phase === state.phase) it.sets_today = setsToday(structureOf(state), it.sets, state.week);
    else delete it.sets_today;
  }
  return data;
}

// ---------- storage ----------
// One record per user, so that entries wait for the person who made them if somebody else logs in on this phone.

const memory = {}; // if the browser refuses to store something, it lasts at least until the app is closed
const get = (key) => { try { return memory[key] ?? localStorage.getItem(key); } catch { return memory[key] ?? null; } };
const put = (key, value) => { try { localStorage.setItem(key, value); delete memory[key]; } catch { memory[key] = value; } };
const user = () => get("training:user");
/** Always read anew: a second tab may have added something. */
const read = () => ({ base: null, queue: [], ids: {}, ...JSON.parse(get(`training:${user()}`) ?? "{}") });
const update = (fn) => { const record = read(); fn(record); put(`training:${user()}`, JSON.stringify(record)); };

const localDay = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10); };
export const current = () => { const { base, queue } = read(); return base && combine(base, queue, localDay()); };
export const waiting = () => read().queue.length;
/** Sessions started on the phone have an id of their own until the server gives them one. */
export const realId = (id) => read().ids[id] ?? id;
export function add(change) {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const c = { id, at: new Date().toISOString(), date: localDay(), ...change };
  c.session = c.type === "start" ? `local-${id}` : realId(c.session);
  update((r) => r.queue.push(c));
}
/** After logging out nothing stays on the phone. */
export function forget() {
  const key = `training:${user()}`;
  for (const k of [key, "training:user", "drafts", "rest", "place"]) { delete memory[k]; try { localStorage.removeItem(k); } catch { /* was never stored */ } }
}

// ---------- server ----------

async function call(method, path, body) {
  const headers = method === "GET" ? {} : { "content-type": "application/json", "x-user-id": user() };
  const res = await fetch(path, { method, redirect: "manual", headers, body: body && JSON.stringify(body), signal: AbortSignal.timeout(15_000) });
  // An expired Access login answers with a redirect to its login page, which only a full page load can follow.
  if (res.status === 401 || res.type === "opaqueredirect") throw Object.assign(new Error("Nicht angemeldet"), { status: 401 });
  if (res.status >= 500) throw Object.assign(new Error("Server"), { status: res.status });
  const data = await res.json(); // anything but JSON is not our server's answer
  if (!res.ok) throw Object.assign(new Error(data.error), { status: res.status });
  return data;
}
const send = (c) => {
  const { date, at, week, unit, plan } = c, path = `/api/sessions/${c.session}`;
  if (c.type === "week") return call("POST", "/api/week", { week, date, plan });
  if (c.type === "start") return call("POST", "/api/sessions", { unit, date, week, at, plan });
  if (c.type === "log") return call("POST", `${path}/log`, { ...c.entry, at });
  if (c.type === "reopen") return call("POST", `${path}/reopen`);
  return c.type === "finish" ? call("POST", `${path}/finish`, { at }) : call("DELETE", path);
};

/** Send the queue in order. Every change can be sent twice without harm, so an answer lost on the way does not matter. */
async function push(refused) {
  for (let c; (c = read().queue[0]); ) {
    let answer;
    try { answer = await send(c); } catch (e) {
      if (e.status === 412) return; // somebody else is logged in: pull switches to their data
      if (![400, 404, 409].includes(e.status)) throw e;
      // Refused for good. Without its session (deleted or replaced through MCP) the rest of the training has no place either.
      const whole = e.status === 404 || c.type === "start";
      update((r) => { r.queue = r.queue.filter((q) => q.id !== c.id && !(whole && q.session === c.session)); });
      refused.push({ gone: e.status === 404, type: c.type, name: c.name });
      continue;
    }
    update((r) => {
      r.queue = r.queue.filter((q) => q.id !== c.id);
      if (c.type === "start") {
        r.ids = Object.fromEntries([...Object.entries(r.ids), [c.session, answer.id]].slice(-20));
        for (const q of r.queue) if (q.session === c.session) q.session = answer.id;
        c.session = answer.id;
      }
      applyChange(r.base, c);
    });
  }
}
async function pull() {
  const [state, plan, exercises] = await Promise.all([call("GET", "/api/state"), call("GET", "/api/plan"), call("GET", "/api/exercises")]);
  put("training:user", String(state.account.id));
  update((r) => {
    const kept = Object.entries(r.base?.finished ?? {}).filter(([id]) => state.recent_sessions.some((s) => String(s.id) === id));
    r.base = { state, plan, exercises, finished: Object.fromEntries(kept) };
  });
}
async function pushAndPull() {
  const refused = [];
  try {
    do { await push(refused); await pull(); } while (waiting());
    return { problem: null, refused };
  } catch (e) {
    return { problem: e.status === 401 ? "login" : e.status >= 500 ? "server" : "offline", refused };
  }
}
let running = null;
/** A finished session with its entries: from the phone if it was finished here, else from the server. */
export const pastSession = async (id) => current()?.finished?.[realId(id)] ?? call("GET", `/api/sessions/${realId(id)}`);
/** Send what is waiting, then fetch the current data. Never throws. One at a time, also across tabs. */
export const sync = () => (running ??= (navigator.locks ? navigator.locks.request("training-sync", pushAndPull) : pushAndPull()).finally(() => { running = null; }));
