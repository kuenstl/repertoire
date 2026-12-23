// Trainingsplan – single-page app, no dependencies.
import advice from "./advice.js";
import focus from "./focus.js";
import muscles, { groups, shortGroups } from "./muscles.js";
import { PHASE_NAMES, weekHint } from "./rules.js";
import { add, current, forget, pastSession, realId, sync, waiting } from "./store.js";
import { createPlayer } from "./player.js";
import poses from "./poses.js";
import { FIELDS, onField, svg } from "./rig.js";
import scenes from "./scenes.js";

const $app = document.getElementById("app"), $status = document.getElementById("status"), $net = document.getElementById("net"), $return = document.getElementById("return");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const kg = (n) => (n === null || n === undefined ? "" : String(Math.round(n * 100) / 100).replace(".", ","));
const dateDe = (d) => new Date(d + "T12:00:00").toLocaleDateString("de-AT", { weekday: "short", day: "numeric", month: "numeric" });
const UNIT_DAY = { A: "Dienstag", B: "Donnerstag", C: "Sonntag", C_home: "Sonntag" }, UNIT_DUE = { A: 1, B: 3, C: 6, C_home: 6 }; // days after Monday
const ICONS = { minus: "M5 12h14", plus: "M5 12h14M12 5v14", left: "M15 5l-7 7 7 7", right: "M9 5l7 7-7 7", close: "M6 6l12 12M18 6L6 18", check: "M5 12.5l4.5 4.5L19 7.5", play: "M8 5.5v13l10.5-6.5z", pause: "M8.5 6v12M15.5 6v12", list: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01", dumbbell: "M7 7.5v9M4 9.5v5M17 7.5v9M20 9.5v5M7 12h10", info: "M12 11v5.5M12 7.5h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" };
const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;

const ui = { page: "today", // or "plan", "exercises": opened from Heute or from the overview of a training
  unit: null, index: null, group: null, error: null, session: null, savedAt: 0,
  planPhase: null, planUnit: null, // picked in "Plan", null = where the plan is right now
  scroll: {}, // how far each page was scrolled when it was left
  from: null, // the exercise that "back" leads to from the overview: { index, y }
  open: new Set(), // what the user has unfolded: survives a re-render
  undo: null, // the last entry and how to take it back
  finished: null, past: null, // a session shown after finishing it, or picked from the list
  week: null, // the plan week picked in "Woche ändern", null while that is closed
  back: null, // where Heute was left for a past session: { y, id }
  asked: null, // the past session being fetched: { id }
  toHeading: false };
const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
let state = null, plan = null, exercises = null, finished = {};

/** What has not been saved yet. Kept on the phone, because the installed app may be thrown out of memory between two sets. */
const store = {
  get(name, fallback) { try { return JSON.parse(localStorage.getItem(name)) ?? fallback; } catch { return fallback; } },
  set(name, value) { try { localStorage.setItem(name, JSON.stringify(value)); } catch { /* private mode: lives as long as the page */ } },
};
let drafts = store.get("drafts", {}); // "session:item" -> what has been typed but not saved
let rest = store.get("rest", null); // the running rest: { since, min, max, text }
let place = store.get("place", null); // where the user is in the training: { session, index, from }

/** Everything the user changes goes through here: it is on screen at once and is sent when there is a connection. */
function change(c) {
  add(c);
  apply(current());
  syncNow();
}
/** Do something that saves. Its result has the same buttons in the same place at once: the second half of a double tap must not hit them. */
function save(fn) {
  if (Date.now() - ui.savedAt < 500) return;
  ui.savedAt = Date.now(); ui.asked = null;
  clearError();
  try { fn(); } catch (e) {
    ui.error = { text: e.message, field: e.field };
    return showError();
  }
  render();
}

let retry = 0, problem = null; // "offline", "server" (it answers with a fault) or "login" while nothing can be sent
async function syncNow() {
  clearTimeout(retry);
  const result = await sync();
  problem = result.problem;
  if (!state && problem === "login" && !returned) return location.replace("/?login");
  for (const r of result.refused) ui.error = { text: r.gone ? "Diese Einheit gibt es nicht mehr." : r.name ? `${r.name} wurde nicht gespeichert: Der Plan hat sich inzwischen geändert.` : "Die letzte Änderung hat der Server nicht angenommen." };
  refresh();
  if (result.refused.length) showError();
  if (!state) render();
  clearTimeout(retry);
  if (problem === "offline" || problem === "server") retry = setTimeout(() => { if (document.visibilityState === "visible") syncNow(); }, 15_000);
}
const typing = () => $app.contains(document.activeElement) && document.activeElement.matches("input");
/** Show what is known by now, unless somebody is typing. */
function refresh() {
  renderNet();
  const data = typing() ? null : current();
  if (!data) return;
  apply(data);
  render(true);
}
/** One line at the top while the server can't be reached. */
function renderNet() {
  const n = waiting(), kept = n ? `${n === 1 ? "1 Eintrag ist" : `${n} Einträge sind`} auf dem Handy gespeichert.` : "";
  const html = !problem || !state ? "" : problem === "login" ? `Anmeldung abgelaufen. ${kept} <a href="/?login">Neu anmelden</a>` : `${problem === "server" ? "Der Server antwortet gerade nicht." : "Offline."} ${kept || "Trainieren geht trotzdem."}`;
  $net.hidden = !html;
  if ($net.dataset.html !== html) $net.innerHTML = $net.dataset.html = html; // read out only when it changes
}
const errorHtml = () => {
  if (!ui.error) return "";
  return `<div class="error" id="error" role="alert"><span>${esc(ui.error.text)}</span>${ui.error.retry ? `<button type="button" data-retry>Nochmal versuchen</button>` : ""}</div>`;
};
/** Every view has a place for errors next to its main button; a past session has its own. Without a re-render the keyboard and the cursor stay. */
function showError() {
  const row = ui.error.past && $app.querySelector(`[data-past="${ui.error.past}"]`)?.closest("li");
  if (row && !row.nextElementSibling?.matches("[data-error]")) row.insertAdjacentHTML("afterend", '<li data-error="past"></li>');
  let slot = row ? row.nextElementSibling : $app.querySelector('[data-error=""]');
  if (!slot) { $app.insertAdjacentHTML("afterbegin", "<div data-error></div>"); slot = $app.firstElementChild; }
  slot.innerHTML = errorHtml();
  slot.scrollIntoView({ block: "nearest" });
  const field = ui.error?.field && $app.querySelector(`[name="${ui.error.field}"]`);
  if (field) {
    field.closest("details")?.setAttribute("open", "");
    field.setAttribute("aria-invalid", "true");
    field.setAttribute("aria-describedby", "error");
    field.focus({ preventScroll: true });
    field.select();
  }
}
function clearError() {
  ui.error = null;
  $app.querySelectorAll("[data-error]").forEach((el) => { el.innerHTML = ""; });
  $app.querySelectorAll("[aria-invalid]").forEach((el) => { el.removeAttribute("aria-invalid"); el.removeAttribute("aria-describedby"); });
}
/** Tell screen readers what has happened. */
const say = (text) => { $status.textContent = text; };

function apply(data) {
  if (state && state.today !== data.state.today) { ui.unit = ui.week = ui.finished = ui.planPhase = ui.planUnit = null; ui.scroll = {}; } // new day, new suggestion
  if (state && state.phase !== data.state.phase) ui.planPhase = null;
  ({ state, plan, exercises, finished } = data);
  const session = state.active_session?.id ?? null;
  if (realId(ui.session) !== session) { ui.index = ui.from = ui.undo = null; }
  if (place && session && realId(place.session) === session) { ui.index = place.index; if (here().overview) ui.from = place.from; } // the app was closed or reloaded in between
  place = null;
  ui.session = session;
  ui.unit ??= state.suggested_unit;
  // Only those of the running session, which may have got its real id by now.
  drafts = Object.fromEntries(Object.entries(drafts).map(([k, v]) => [k.split(":"), v]).filter(([[id]]) => String(realId(id)) === String(session)).map(([[, item], v]) => [`${session}:${item}`, v]));
  store.set("drafts", drafts);
  if (!state.active_session) stopRest();
}

// ---------- pieces ----------
const img = (it, cls) => (it.image ? `<img class="${cls}" src="/img/${esc(it.image)}" alt="" loading="lazy" width="144" height="144">` : `<span class="${cls} noimg">${icon("dumbbell")}</span>`);
/** Name of the pictogram: the key of everything that is written or generated per exercise (focus, scenes, advice, muscles). */
const key = (it) => String(it.image ?? "").replace(/\.svg$/, "");
/** The unit whose colour is on screen; none on the pages that belong to no unit. */
const unitOnScreen = () => (ui.page === "plan" ? planAt().unit : ui.page === "exercises" ? "none" : (ui.past ?? state.active_session ?? (ui.finished && { unit: counts(ui.finished).open ? "none" : ui.finished.unit }))?.unit ?? ui.unit); // a unit left early ends without its colour
/** A generated figure, drawn for the colour it stands on, as the address of an <img>; with all its technique points if asked for. */
const figureUrl = (name, unit, all) => `data:image/svg+xml,${encodeURIComponent(svg(name, poses[name], { colours: onField(unit), focus: all && focus[name] }))}`;
/** The large figure in the coloured head of a page. */
/** Large and in the colour of the unit. Whoever hangs from a bar reaches below the floor line, where the picture is cut otherwise. */
const hero = (it, unit) => (poses[key(it)] ? `<img class="hero ${/^(klimmzug|dead-hang)/.test(key(it)) ? "hangs" : ""}" src="${figureUrl(key(it), unit)}" alt="" width="240" height="240">` : img(it, "hero"));
/** Numbered technique points for the item's pictogram, if there are any. */
const points = (it) => focus[key(it)];
/** Attributes of a button that opens the technique view. */
const opens = (it) => `data-technique="${esc(key(it))}" data-title="${esc(it.name)}"`;
const dose = (it, sets = it.sets) => (sets ? `${sets} × ${esc(it.reps)}` : esc(it.reps ?? ""));
/** The same, large: "/ Seite" is not a number and stays small. */
const bigDose = (it, sets) => { const text = dose(it, sets); return `<b class="${text.replace(" / Seite", "").length > 7 ? "long" : ""}">${text.replace(" / Seite", " <small>/ Seite</small>")}</b>`; };
const repsList = (reps) => esc(reps).replace(/\s*,\s*/g, " / ");
const weightText = (it, w) => (w === null || w === undefined ? null : `${it.per_hand ? "2 × " : ""}${kg(w)} kg`);
/** "0" is the card's number for what comes before the main exercises. */
const number = (it) => (it.label === "0" ? "Vorab" : `Übung ${esc(it.label)}`);
/** The card's number in front of the name: 3a and 3b are done in turns. */
const label = (it) => (it.label === "0" ? "" : `<span class="label">${esc(it.label)}</span> `);
const before = (it) => (it.label === "0" ? "Vorab, " : "");
const ABBR = { LH: "Langhantel", KH: "Kurzhantel", KB: "Kettlebell", BWS: "Brustwirbelsäule", RDL: "Rumänisches Kreuzheben" };
/** Abbreviations used in a text, written out. */
const abbr = (text) => Object.entries(ABBR).filter(([a]) => new RegExp(`(^|[^A-Za-zÄÖÜäöü])${a}(?![A-Za-zÄÖÜäöü])`).test(text)).map(([a, full]) => `${a} = ${full}`).join(", ");
const unitShort = (unit) => esc(unit.replace("_home", " zuhause"));

/** List row of a plan item that opens the technique view as a whole. Without a known pictogram that view still has what the plan says. */
const techRow = (it, inner) => `<li><button type="button" class="rowbtn" data-item="${it.id}" aria-haspopup="dialog">${inner}<span class="sr-only">, worauf achten</span></button></li>`;
const rowText = (it, meta) => `<span class="grow"><span class="name">${it.label ? label(it) : ""}${esc(it.name)}</span><br><span class="meta">${meta}</span></span>`;
/** "Körpergewicht" with the note "ab W3 2 × 6 kg": the target changes within the phase. Without a week both are named. */
function targetText(it, week) {
  const [, from, later] = /^ab W(\d+) (.+)$/.exec(it.note ?? "") ?? [];
  if (!from) return it.target ?? "";
  return week >= Number(from) ? later : [it.target, `ab Woche ${from} ${later}`].filter(Boolean).join(", ");
}
/** At home the note is what makes an exercise harder from phase to phase ("3 s ab"); "normal" says nothing. */
const variant = (it) => (it.note && it.note !== "normal" ? it.note : "");
/** Left what to do and the target, right the last weight. */
function itemRow(it, sets, week) {
  const target = targetText(it, week), amount = [dose(it, sets), it.unit === "C_home" && esc(variant(it))].filter(Boolean).join(", ");
  const aim = target === "Körpergewicht" ? "" : esc(/^\d/.test(target) ? `Ziel ${target}` : target), last = it.current_weight !== null && it.phase === state.phase;
  return techRow(it, `${img(it, "thumb")}<span class="grow"><span class="name">${label(it)}${esc(it.name)}</span> <span class="amount">${before(it)}${amount}</span>
    ${aim ? `<span class="meta">${aim}</span>` : ""}</span>${last ? `<span class="right"><b>${weightText(it, it.current_weight)}</b> <span class="meta">zuletzt</span></span>` : ""}`);
}
/** Part that can be unfolded and stays that way. */
const fold = (id, title, body) => `<details data-fold="${id}" ${ui.open.has(id) ? "open" : ""}><summary>${title}</summary>${body}</details>`;
const CHECKLISTS = { warmup: "Aufwärmen (ca. 15 min)", cooldown: "Cool-down (ca. 5 min)" };
const AFTERWARDS = `<p class="small muted">Danach 25–30 min locker rudern, Gesprächstempo.</p>`;
/** Warm-up or cool-down for a unit: { phase, unit, items }, a running session or a page of the plan. */
function checklist(unit, on, session) {
  // What the unit lists as its own step ("0") is not repeated in the warm-up, and "ab Phase 2, nur an Tag A" is left out elsewhere.
  const own = (it) => on.items.some((x) => x.label === "0" && x.exercise_id === it.exercise_id);
  const fits = (it) => { const [, from, day] = /^ab Phase (\d)(?:, nur an Tag (\w))?/.exec(it.note ?? "") ?? []; return !from || (on.phase >= Number(from) && (!day || day === on.unit)); };
  const rows = plan.items.filter((p) => p.phase === 0 && p.unit === unit && !own(p) && fits(p));
  return fold(unit, `<h2>${CHECKLISTS[unit]}</h2>`, `<ul class="list">${rows.map((it) =>
    techRow(it, `${img(it, "thumb")}${rowText(it, `<b>${esc(it.reps)}</b> ${esc(it.cue)}`)}`)).join("")}</ul>
    ${unit !== "warmup" ? "" : session ? `<p class="small muted">Die Aufwärmsätze mit Gewicht stehen bei der ersten Hauptübung.</p>`
      : `<p class="small muted">Dann Aufwärmsätze vor der ersten Hauptübung: leer × 8 → 50 % × 6 → 70 % × 4 → 85 % × 2. Vor der zweiten reichen 1–2.</p>`}`);
}
const demoNote = () => (state.account.demo ? `<p class="hint"><b>Demo mit Beispieldaten.</b> Alles ausprobieren ist erlaubt: Einträge sehen alle Besucher, und jede Nacht wird zurückgesetzt.</p>` : "");
const accountLine = () => (state.account.email ? `<p class="muted small account">Angemeldet als ${esc(state.account.email)}. <a href="/cdn-cgi/access/logout" data-logout>Abmelden</a></p>` : "");
/** Installing: Android and desktop browsers offer it to the page, on the iPhone it is in the share menu. */
const installLine = () => (installed ? "" : ui.install ? `<button type="button" class="btn install" data-install>App installieren</button>`
  : navigator.standalone === false ? `<p class="muted small install">Als App installieren: im Browser auf Teilen, dann „Zum Home-Bildschirm“.</p>` : "");

// ---------- sets, reps and weights ----------
/** "6–8 / Seite", "20–30 s": what one set should reach. null if it can't be counted in one number ("max. − 2"). */
function repRange(it) {
  const m = /^(\d+)(?:–(\d+))?(?: (s|m))?(?: \/ Seite)?$/.exec(it.reps ?? "");
  return m && it.sets_today ? { top: Number(m[2] ?? m[1]), unit: m[3] ?? "", step: m[3] ? 5 : 1 } : null;
}
/** "6,6,5" -> [6, 6, 5]; null for any other text. */
const parseReps = (s) => (/^\d+(\s*,\s*\d+)*$/.test(s ?? "") ? s.split(",").map(Number) : null);
const usualWeight = (it) => it.current_weight ?? it.target_min;
const draftKey = (s, it) => `${s.id}:${it.id}`;
/** What the form of an exercise holds: the unsaved entry, else the saved one, else the suggestion. */
function entry(s, it) {
  const { log } = it;
  const w = log?.status === "done" ? log.weight_kg : usualWeight(it); // a set saved without weight stays without
  return { weight: kg(w), reps: log?.reps ?? "", rir: log?.rir ?? "", ...drafts[draftKey(s, it)] };
}
function setDraft(s, it, change) {
  drafts[draftKey(s, it)] = { ...entry(s, it), ...change };
  store.set("drafts", drafts);
}
function dropDraft(s, itemId) {
  delete drafts[`${s.id}:${itemId}`];
  store.set("drafts", drafts);
}
/** Reps per set, null = not done yet. Falls back to a text field (null) if the reps can't be counted or something else has been written. */
function setsOf(s, it) {
  const { reps } = entry(s, it);
  if (!repRange(it)) return null;
  const done = Array.isArray(reps) ? reps : reps ? parseReps(reps) : [];
  return done && [...done, ...Array(Math.max(0, it.sets_today - done.length)).fill(null)];
}
const repsText = (reps) => (Array.isArray(reps) ? reps.filter((n) => n !== null).join(",") : reps.trim());

/** Reserve that can be counted; "explosiv" is none and belongs to the notes. */
const hasRir = (it) => /\d/.test(it.rir ?? "");
const RIR_TEXT = "RIR heißt „Reps in Reserve“: So viele saubere Wiederholungen wären am Ende des Satzes noch gegangen.";
const rirButton = (text = "Reserve (RIR)") => `<button type="button" class="explain" data-toggle="rir" aria-label="Reserve (RIR) erklären" aria-expanded="${ui.open.has("rir")}">${text} ${icon("info")}</button>`;
const isMain = (it) => it.label !== "0" && it.target_min !== null;
/** Warm-up sets before the first main exercise, rounded to weights that exist. */
function rampSets(it, working) {
  const barbell = /(^|-)lh(-|$)/.test(it.exercise_id), empty = barbell ? "leer" : "ohne Gewicht", steps = [];
  for (const [share, reps] of [[0, 8], [0.5, 6], [0.7, 4], [0.85, 2]]) {
    const w = Math.round((working * share) / it.step_kg) * it.step_kg;
    const text = w <= (barbell ? 20 : 0) ? empty : weightText(it, w);
    if (w < working && !steps.some((x) => x.text === text)) steps.push({ text, reps });
  }
  return steps.map((x) => `${x.text} × ${x.reps}`).join(" → ");
}
function rampHtml(s, it) {
  let working = null;
  try { working = parseKg(entry(s, it).weight); } catch { /* being typed */ }
  return working ? `<p><b>${rampSets(it, working)}</b></p><p class="small muted">Gerechnet für ${weightText(it, working)}. Vor der zweiten Hauptübung reichen 1–2 Aufwärmsätze.</p>` : `<p class="muted">Zuerst das Gewicht für heute eintragen.</p>`;
}
/** Time to go up: every set reached the top of the range last time, with enough in reserve. Not in the weeks that hold the weight. */
function goUp(s, it) {
  const reps = parseReps(it.last?.reps), range = repRange(it);
  if (!range || !reps || !it.last.weight_kg || [4, 8, 12].includes(s.week)) return false;
  const reserve = parseInt(it.rir, 10), had = parseInt(it.last.rir, 10);
  if (it.target_max !== null && it.last.weight_kg >= it.target_max) return false; // top of this phase's target
  return reps.length >= it.sets && reps.every((n) => n >= range.top) && !(had < reserve);
}
function lastLine(s, it) {
  if (!it.last) return `<p class="last muted">Noch kein Eintrag.${it.target_min ? " Vorgeschlagen ist das untere Ende des Ziels: lieber leicht beginnen." : ""}</p>`;
  const { date, weight_kg, reps, rir } = it.last;
  const what = [weightText(it, weight_kg), reps && repsList(reps), rir && `RIR ${esc(rir)}`].filter(Boolean).map((x, i) => `<${i ? "span" : "b"} class="nowrap">${x}</${i ? "span" : "b"}>`).join(", ");
  const more = goUp(s, it) && !it.log ? weight_kg + it.step_kg : null, on = more !== null && entry(s, it).weight === kg(more);
  return `<p class="last"><span class="muted">Zuletzt am ${esc(dateDe(date).replace(/^\S+ /, ""))}</span> ${what || "erledigt"}</p>
    ${more ? `<div class="row up"><p class="grow">Alle Sätze am oberen Ende geschafft. Heute ${kg(it.step_kg)} kg mehr?</p>
      <button type="button" class="btn small ${on ? "on" : ""}" data-up="${kg(on ? weight_kg : more)}" data-focus="up" aria-pressed="${on}">${on ? icon("check") : ""}+${kg(it.step_kg)} kg</button></div>` : ""}`;
}

// ---------- rest between sets ----------
function startRest(it) {
  const m = /^(\d+)(?:–(\d+))? (s|min)$/.exec(it.rest ?? "");
  if (!m) return;
  const f = m[3] === "min" ? 60 : 1;
  rest = { since: Date.now(), min: m[1] * f, max: (m[2] ?? m[1]) * f, text: it.rest, told: false };
  store.set("rest", rest);
}
function stopRest() { rest = null; store.set("rest", null); }
function restHtml() {
  return `<div class="rest" data-rest hidden><i data-rest-fill></i><span role="timer"><b data-clock></b> <span data-rest-text></span></span>
    <button type="button" class="iconbtn" data-rest-stop aria-label="Pausenuhr ausblenden">${icon("close")}</button></div>`;
}
const clockText = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
/** Counts down to the shortest rest the plan gives, then says that it is over and for how long. */
function tick() {
  const sec = rest ? Math.max(0, Math.floor((Date.now() - rest.since) / 1000)) : 0;
  if (rest && sec > rest.max + 600) stopRest(); // forgotten
  const box = $app.querySelector("[data-rest]"), ready = rest && sec >= rest.min;
  if (rest && !rest.told && ready) {
    rest.told = true;
    store.set("rest", rest);
    if (sec < rest.min + 5) { navigator.vibrate?.(200); say("Pause vorbei."); }
  }
  const back = $return.querySelector("[data-back-rest]");
  if (back) { back.textContent = !rest ? "" : ready ? "bereit" : `Pause ${clockText(rest.min - sec)}`; back.classList.toggle("ready", !!ready); }
  if (!box) return;
  box.hidden = !rest;
  if (!rest) return;
  box.classList.toggle("ready", ready);
  box.querySelector("[data-clock]").textContent = ready ? "Bereit" : clockText(rest.min - sec);
  box.querySelector("[data-rest-fill]").style.transform = `scaleX(${Math.min(1, sec / rest.min)})`;
  box.querySelector("[data-rest-text]").textContent = ready ? `nach ${clockText(sec)}` : `Pause, ${rest.text}`;
}
setInterval(tick, 1000);

// ---------- Heute ----------
/** The way to the plan and to all exercises: at hand, but below what is done today. */
const lookUp = () => `<nav aria-label="Nachschlagen"><h2>Nachschlagen</h2><ul class="list">${[["plan", "12-Wochen-Plan", "Alle Phasen und Einheiten"], ["exercises", `Alle Übungen (${exercises.length})`, "Nach Muskelgruppe, mit Bewegung und Technik"]]
  .map(([page, title, meta]) => `<li><button type="button" class="rowbtn" data-page="${page}"><span class="grow"><span class="name">${title}</span><br><span class="meta">${meta}</span></span>${icon("right")}</button></li>`).join("")}</ul></nav>`;
function sessionRow(s) {
  return `<li><button type="button" class="rowbtn" data-past="${s.id}"><span class="grow"><span class="name">Einheit ${unitShort(s.unit)}, ${esc(dateDe(s.date))}</span><br>
    <span class="meta">${String(ui.asked?.id) === String(s.id) ? "Lädt …" : `Woche ${s.week}, ${s.done} erledigt${s.skipped ? `, ${s.skipped} übersprungen` : ""}${s.status === "active" ? ", läuft" : ""}`}</span></span>${icon("right")}</button></li>`;
}
/** Both variants of C count as the same unit. */
const doneBase = () => new Set(state.done_units.map((u) => u.replace("_home", "")));
/** Shows a week before it is saved: it moves the whole plan. */
function weekControl() {
  const w = ui.week, phase = Math.ceil(w / 4), same = w === state.week && !state.block_finished;
  return `<div class="weekctl"><div class="row" role="group" aria-label="Planwoche"><span class="grow small">Diese Kalenderwoche ist Planwoche <b>${w}</b>${phase !== state.phase ? ` (Phase ${phase})` : ""}. Der Plan verschiebt sich mit.</span>
      <button class="iconbtn" data-pick="${w - 1}" data-focus="week-" aria-label="Eine Woche zurück" ${w <= 1 ? "disabled" : ""}>${icon("minus")}</button><button class="iconbtn" data-pick="${w + 1}" data-focus="week+" aria-label="Eine Woche vor" ${w >= 12 ? "disabled" : ""}>${icon("plus")}</button></div>
    <button class="btn slim" data-week="${w}" data-focus="week" ${same ? "disabled" : ""}>${same ? "Aktuelle Woche" : `Woche ${w} übernehmen`}</button></div>`;
}
/** The one way to pick a unit, on Heute and in the plan. */
const seg = (name, cls, buttons) => `<div class="seg ${cls}" role="group" aria-label="${name}">${buttons.join("")}</div>`;
const segButton = (data, on, title, mark) => `<button type="button" ${data} class="${on ? "on" : ""}" aria-pressed="${on}"><span>${title}</span> <small>${mark}</small></button>`;
const unitSeg = (data, unit, running, cls = "") => seg("Einheit", `units-seg ${cls}`, state.units.map((u) => segButton(`data-${data}="${u.id}"`, u.id === unit, esc(u.name.replace("Einheit ", "")), unitMark(u.id, running))));
/** Second line of a unit's button: done and next only in the running phase, else the day. */
function unitMark(u, running) {
  if (running && doneBase().has(u.replace("_home", ""))) return `${icon("check")}<span class="sr-only">diese Woche erledigt</span>`;
  if (running && u === state.suggested_unit) return "<b>dran</b>";
  return u === "C_home" ? "statt C" : UNIT_DAY[u].slice(0, 2);
}
function unitLine(done, today) {
  const u = ui.unit, day = (new Date(state.today + "T12:00:00").getDay() + 6) % 7;
  if (done.has(u.replace("_home", ""))) return state.done_units.includes(u) ? "Diese Woche schon erledigt." : u === "C" ? "Diese Woche schon zuhause erledigt." : "Einheit C ist diese Woche schon erledigt.";
  const instead = u === "C_home" ? "Statt Einheit C, nur mit Körpergewicht. " : "";
  return instead + (UNIT_DUE[u] === day ? "Heute dran." : `Geplant am ${UNIT_DAY[u]}${today ? "" : ", heute geht auch"}.`);
}
function viewToday() {
  const items = plan.items.filter((p) => p.phase === state.phase && p.unit === ui.unit);
  const done = doneBase(), complete = done.size >= 3, next = state.suggested_unit, over = state.block_finished;
  const today = state.recent_sessions.find((s) => s.date === state.today && s.status === "done");
  const again = done.has(ui.unit.replace("_home", "")), name = esc(state.units.find((u) => u.id === ui.unit).name);
  const cut = items.some((it) => it.sets_today !== it.sets) ? " Die Sätze unten sind schon gekürzt." : "";
  const hint = over ? "Weiter geht es mit einem neuen Block und leicht höheren Startgewichten. Dafür „Woche ändern“ antippen und Woche 1 übernehmen." : state.hint;
  const short = abbr(items.map((it) => it.name).join(" ")), lead = items.find(isMain) ?? items[0];
  return `<header class="field lead">
      <div class="row top"><p class="grow"><b>Woche ${state.week} / 12</b> <span class="nowrap">${esc(state.phase_name)}</span></p>
        <button class="link" data-weekctl aria-expanded="${ui.week !== null}">${ui.week !== null ? "Abbrechen" : "Woche ändern"}</button></div>
      <h1 class="${over || name.length > 9 ? "" : "giant"}" tabindex="-1">${over ? "12 Wochen geschafft" : name}</h1>
      <p class="sub">${items.length} Übungen. ${unitLine(done, today)}</p>
      ${lead ? `<div class="pose">${hero(lead, ui.unit)}</div>` : ""}
    </header>
    ${ui.week !== null ? weekControl() : ""}
    ${unitSeg("unit", ui.unit, true)}
    ${complete ? `<p class="hint"><b>Alle 3 Einheiten dieser Woche erledigt.</b> ${over ? "" : state.week === 12 ? "Das war die letzte Woche des Plans." : `Weiter am ${UNIT_DAY[next]} mit Einheit ${next}.`}</p>`
      : `<p class="muted small">${today ? `Heute schon trainiert: Einheit ${unitShort(today.unit)}. ` : ""}${done.size} von 3 Einheiten diese Woche erledigt.</p>`}
    ${hint ? `<p class="hint">${esc(hint)}${cut}</p>` : ""}
    ${state.recent_sessions.length ? "" : `<p class="hint">Drei Einheiten pro Woche: A am Dienstag, B am Donnerstag, C am Sonntag. Jede beginnt mit dem Aufwärmen. Eine Übung antippen zeigt, worauf du achten sollst. Der ganze Plan und alle Übungen stehen weiter unten.</p>`}
    ${demoNote()}
    <h2 class="sr-only">Übungen</h2>
    <ul class="list">${items.map((it) => itemRow(it, it.sets_today, state.week)).join("")}</ul>
    ${short ? `<p class="muted small">${short}</p>` : ""}
    ${lookUp()}
    ${state.recent_sessions.length ? `<h2>Letzte Einheiten</h2><ul class="list">${state.recent_sessions.map(sessionRow).join("")}</ul>` : ""}
    ${installLine()}${accountLine()}
    <div class="bar startbar"><div data-error></div>
      <button class="btn ${today || again ? "" : "primary"}" data-start>${again ? `${name} nochmal starten` : today ? `Trotzdem ${name} starten` : `${name} starten`}</button></div>`;
}

/** What was logged in a session; under the name it was logged for, even if the plan has changed since. */
function loggedList(s) {
  return `<ul class="list">${s.items.map((it) => {
    const { log } = it, name = log && log.exercise_id !== it.exercise_id ? log.exercise_name : it.name;
    const meta = !log ? "offen" : log.status === "skipped" ? "übersprungen" : [log.reps && repsList(log.reps), log.rir && `RIR ${esc(log.rir)}`].filter(Boolean).join(", ") || "erledigt";
    return `<li class="${log?.status === "done" ? "" : "not"}">${rowText({ name, label: it.label }, `${before(it)}${meta}`)}<span class="right"><b>${(log?.status === "done" && weightText(it, log.weight_kg)) || ""}</b></span></li>`;
  }).join("")}</ul>`;
}
const canReopen = (s) => s.status === "done" && !state.active_session && state.recent_sessions[0]?.id === realId(s.id);
const counts = (s) => {
  const done = s.items.filter((it) => it.log?.status === "done").length, skipped = s.items.filter((it) => it.log?.status === "skipped").length;
  return { done, skipped, open: s.items.length - done - skipped };
};
const countText = ({ done, skipped, open }) => `${done} erledigt${skipped ? `, ${skipped} übersprungen` : ""}${open ? `, ${open} offen` : ""}`;

function viewPast(s) {
  return `<header class="field"><h1 tabindex="-1">${esc(s.unit_name)}</h1>
      <p class="sub">${esc(dateDe(s.date))}, Woche ${s.week}. ${countText(counts(s))}.</p></header>
    ${s.note ? `<p>${esc(s.note)}</p>` : ""}
    ${loggedList(s)}
    <div data-error></div>
    ${canReopen(s) ? `<div class="actions"><button class="btn" data-reopen>Wieder öffnen und ändern</button></div>` : ""}`;
}

/** Right after finishing: what was achieved and when it goes on. */
function viewFinished(s) {
  const minutes = Math.round((Date.parse(s.finished_at) - Date.parse(s.started_at)) / 60000), c = counts(s);
  const up = s.items.filter((it) => it.log?.weight_kg && it.last?.weight_kg && it.log.weight_kg > it.last.weight_kg);
  const week = doneBase().size, next = state.suggested_unit;
  const due = UNIT_DUE[next], day = (new Date(state.today + "T12:00:00").getDay() + 6) % 7;
  const when = week >= 3 ? ` nächste Woche am ${UNIT_DAY[next]}` : due > day ? ` am ${UNIT_DAY[next]}` : "";
  const facts = [[`${c.done} / ${s.items.length}`, "Übungen erledigt"], minutes >= 5 && minutes <= 240 && [minutes, "Minuten"], [`${week} / 3`, "Einheiten diese Woche"]].filter(Boolean);
  return `<header class="field lead end"><h1 tabindex="-1">${esc(s.unit_name).replace(" ", "&nbsp;")} ${c.open ? "abgeschlossen" : "geschafft"}</h1>
      <dl class="tally">${facts.map(([n, what]) => `<div><dt>${what}</dt><dd>${n}</dd></div>`).join("")}</dl></header>
    ${c.done < s.items.length ? `<p>${countText(c)}.</p>` : ""}
    ${up.length ? `<h2>Mehr Gewicht als letztes Mal</h2><ul class="list">${up.map((it) =>
      `<li>${img(it, "thumb")}${rowText(it, `vorher ${weightText(it, it.last.weight_kg)}`)}<span class="right"><b>${weightText(it, it.log.weight_kg)}</b></span></li>`).join("")}</ul>` : ""}
    <p class="hint">${week >= 3 ? "<b>Alle 3 Einheiten dieser Woche sind erledigt.</b> " : ""}Weiter geht es mit Einheit ${next}${when}.</p>
    ${canReopen(s) ? `<div class="actions"><button class="btn" data-reopen>Wieder öffnen und ändern</button></div>` : ""}
    <div class="bar startbar"><div data-error></div><button class="btn primary" data-back>Fertig</button></div>`;
}

// ---------- Training ----------
function firstOpen(s) {
  const i = s.items.findIndex((it) => !it.log);
  return i === -1 ? s.items.length : i;
}
const undoHtml = () => (ui.undo ? `<div class="undo"><span>${esc(ui.undo.text)}</span><button type="button" data-undo>Rückgängig</button></div>` : "");

/** As long as nothing is logged, a unit started by mistake can be swapped. */
const OTHER_UNIT = `<button type="button" class="link" data-other>Andere Einheit wählen</button>`;
function viewOverview(s) {
  const c = counts(s), n = s.items.length;
  const earlier = state.recent_sessions.filter((x) => x.id !== s.id);
  const right = ({ log, ...it }) => (!log ? '<span class="muted">offen</span>' : log.status === "skipped" ? '<span class="muted">übersprungen</span>' : `<b>${weightText(it, log.weight_kg) ?? "erledigt"}</b>`);
  return `<header class="field">${sessionTop(s)}<h1 tabindex="-1">${!c.open ? "Geschafft" : c.open === n ? "Übersicht" : `Noch ${c.open} offen`}</h1>
      <p class="sub">${countText(c)}. Antippen, um einen Eintrag zu öffnen.</p></header>
    ${undoHtml()}
    <ul class="list">${s.items.map((it, i) =>
      `<li><button type="button" class="rowbtn" data-go="${i}">${img(it, "thumb")}${rowText(it, `${before(it)}${dose(it, it.sets_today)}`)}<span class="right">${right(it)}</span></button></li>`).join("")}</ul>
    ${checklist("cooldown", s, true)}
    ${AFTERWARDS}
    ${fold("progress", "<h2>Wann steigern?</h2>", PROGRESS)}
    ${lookUp()}
    ${earlier.length ? fold("recent", "<h2>Letzte Einheiten</h2>", `<ul class="list">${earlier.map(sessionRow).join("")}</ul>`) : ""}
    <div class="actions">${c.open ? `<button class="btn" data-finish>Trotzdem abschließen</button>` : ""}
      ${c.open === n ? OTHER_UNIT : `<button class="link" data-abort>Training abbrechen und Einträge löschen</button>`}</div>
    <div class="bar startbar">${restHtml()}<div data-error></div>
      ${c.open ? `<button class="btn primary" data-go="${firstOpen(s)}" data-focus="next-open">Zur nächsten offenen Übung</button>` : `<button class="btn primary" data-finish>Training abschließen</button>`}</div>`;
}

/** One button per set, next to the weight. Reps that can't be counted get a text field instead, see repsField. */
function setsHtml(s, it) {
  const sets = setsOf(s, it), range = repRange(it);
  if (!sets) return "";
  const what = range.unit === "s" ? "Sekunden" : range.unit === "m" ? "Meter" : "Wiederholungen", next = sets.indexOf(null);
  return `<fieldset class="sets"><legend>Satz geschafft? Antippen, nochmal: −${range.step} ${range.unit || "Wdh."}</legend><div class="setrow">${sets.map((n, i) =>
    `<button type="button" class="set ${n === null ? (i === next ? "next" : "") : "on"}" data-set="${i}" aria-label="Satz ${i + 1}: ${n === null ? "offen" : `${n} ${what}`}">${n === null ? i + 1 : `${n}${range.unit ? `<small>${range.unit}</small>` : ""}`}</button>`).join("")}</div></fieldset>`;
}
const repsField = (s, it) => (setsOf(s, it) ? "" : `<label class="field-label">Wiederholungen (optional)<input name="reps" autocomplete="off" value="${esc(repsText(entry(s, it).reps))}"></label>`);

/** Unit, position and progress: the first line of the coloured head during a training. */
function sessionTop(s) {
  const n = s.items.length, c = counts(s), it = s.items[ui.index];
  return `<div class="row top"><p class="grow"><b>${esc(s.unit_name)}</b> <span class="nowrap">Woche ${s.week}</span></p><p>${it ? `${number(it)}, ${ui.index + 1} von ${n}` : `${n - c.open} von ${n}`}</p></div>
    <div class="steps" role="img" aria-label="${countText(c)}">${s.items.map((x, i) => `<i class="${x.log?.status ?? ""} ${i === ui.index ? "cur" : ""}"></i>`).join("")}</div>`;
}
function viewExercise(s) {
  const n = s.items.length, it = s.items[ui.index], { log } = it, e = entry(s, it);
  const showWeight = usualWeight(it) !== null || (log?.weight_kg ?? null) !== null;
  const perHand = it.per_hand ? " pro Hantel" : "";
  const input = `<span class="kg">${it.per_hand ? "<span>2 ×</span>" : ""}<input name="weight" id="weight" inputmode="decimal" autocomplete="off" enterkeyhint="done" aria-label="Gewicht heute in kg${perHand}" value="${esc(e.weight)}"><span>kg</span></span>`;
  const stepper = `<div class="weight ${it.per_hand ? "hand" : ""}"><button type="button" class="iconbtn" data-step="${-it.step_kg}" aria-label="${kg(it.step_kg)} kg weniger">${icon("minus")}</button>${input}
    <button type="button" class="iconbtn" data-step="${it.step_kg}" aria-label="${kg(it.step_kg)} kg mehr">${icon("plus")}</button></div>`;
  const counted = hasRir(it), notes = [it.note, counted ? null : it.rir].filter(Boolean).join(", ");
  const facts = [[it.target && it.target !== "Körpergewicht" ? "Ziel" : "", esc(it.target)], [counted ? "RIR" : "", esc(it.rir)], [it.rest ? "Pause" : "", esc(it.rest)]].filter(([t]) => t);
  const short = abbr([it.name, it.cue, it.note].join(" "));
  const nextUp = s.items.slice(ui.index + 1).find((x) => !x.log);
  return `<form class="exercise" data-log="${it.id}" novalidate>
      <header class="field lead">${sessionTop(s)}
        <h1 tabindex="-1">${esc(it.name)}</h1>
        ${points(it) ? `<button type="button" class="pose" ${opens(it)} aria-haspopup="dialog">${hero(it, s.unit)}<span class="tech">${icon("play")} Worauf achten</span></button>` : `<div class="pose">${hero(it, s.unit)}</div>`}
      </header>
      <div class="do">
        ${undoHtml()}
        <div class="dosage"><p class="dose">${bigDose(it, it.sets_today)}</p>
          ${facts.length ? `<dl class="facts">${facts.map(([t, v]) => `<div><dt>${t === "RIR" ? rirButton("RIR") : t}</dt><dd>${v}</dd></div>`).join("")}</dl>` : ""}</div>
        ${counted && ui.open.has("rir") ? `<p class="small hint">${RIR_TEXT}</p>` : ""}
        ${ui.index === 0 && !log ? checklist("warmup", s, true) : ""}
        ${notes || it.sets_today !== it.sets ? `<p class="notes">${[notes && `<b>${esc(notes)}</b>`, it.sets_today !== it.sets && `Entlastung, sonst ${it.sets} Sätze.`].filter(Boolean).join(" ")}</p>` : ""}
        <p class="cue">${esc(it.cue)}</p>
        ${short ? `<p class="small muted">${short}</p>` : ""}
        ${lastLine(s, it)}
        ${isMain(it) && s.items.find(isMain) === it && !log ? fold("ramp", "Aufwärmsätze", `<div data-ramp>${rampHtml(s, it)}</div>`) : ""}
        ${showWeight ? "" : fold("extra", `Zusatzgewicht${perHand}`, stepper)}
        <div class="second">${repsField(s, it)}<label class="field-label">RIR heute (optional)<input name="rir" inputmode="numeric" autocomplete="off" enterkeyhint="done" value="${esc(e.rir)}"></label></div>
        <div class="row nextup"><p class="grow">${nextUp ? `Danach: ${esc(nextUp.name)}${nextUp.note ? ` (${esc(nextUp.note)})` : ""}` : "Danach: Abschluss und Cool-down"}</p>
          ${log ? `<button class="link" type="button" data-reset="${it.id}">Zurücksetzen</button>` : `<button class="link" type="button" data-skip="${it.id}">Überspringen</button>`}</div>
        <div class="exnav"><button type="button" class="iconbtn" data-go="${ui.index - 1}" data-focus="prev" aria-label="Vorige Übung" ${ui.index ? "" : "disabled"}>${icon("left")}</button>
          <button type="button" class="btn small" data-go="${n}" data-focus="overview">${icon("list")} Übersicht</button>
          <button type="button" class="iconbtn" data-go="${ui.index + 1}" data-focus="next" aria-label="${ui.index + 1 < n ? "Nächste Übung" : "Zum Abschluss"}">${icon("right")}</button></div>
        ${ui.index === 0 && s.items.every((x) => !x.log) ? `<div class="other">${OTHER_UNIT}</div>` : ""}
      </div>
      <div class="bar">${restHtml()}<div data-error></div>
        ${log ? `<p class="state">${log.status === "done" ? `${icon("check")} Erledigt. Änderungen hier speichern:` : "Übersprungen"}</p>` : ""}
        ${setsHtml(s, it)}
        <div class="bar-row">${showWeight ? stepper : ""}<button class="btn primary" type="submit">${log?.status === "done" ? "Speichern" : "Erledigt"}</button></div></div>
    </form>`;
}
function viewSession(s) {
  if (ui.index === null || ui.index > s.items.length) ui.index = firstOpen(s);
  return ui.index >= s.items.length ? viewOverview(s) : viewExercise(s);
}

// ---------- Plan ----------
/** Phase and unit on screen: what was picked, else the running training, else what is next. */
const planNow = () => state.active_session ?? { phase: state.phase, unit: state.suggested_unit };
const planAt = () => ({ phase: ui.planPhase ?? planNow().phase, unit: ui.planUnit ?? planNow().unit });
const planItems = ({ phase, unit }) => plan.items.filter((it) => it.phase === phase && it.unit === unit);
function phaseLine(p, cut) {
  const now = state.block_finished ? "Plan abgeschlossen" : `aktuell ist Woche ${state.week}`, last = weekHint(p * 4, false).replace(/(\d)–(\d)/g, "$1\u2060–\u2060$2"); // a range stays in one line
  return `<p class="small"><b>${esc(PHASE_NAMES[p])}</b>, Wochen ${p * 4 - 3}–${p * 4}, ${now}.<br>${esc(last)}${cut ? " Die Sätze unten sind schon gekürzt." : ""}</p>`;
}
const PROGRESS = `<ul class="rules"><li>Alle Sätze am oberen Ende der Wiederholungen geschafft: Beine <span class="nowrap">2,5–5 kg</span> mehr, Oberkörper <span class="nowrap">1–2,5 kg</span> mehr.</li>
  <li>Ziel zweimal verfehlt: <span class="nowrap">10 %</span> weniger.</li>
  <li>In Woche 4, 8 und 12 nicht steigern, und nicht über das Ziel der Phase hinaus.</li>
  <li>Maßgeblich ist die Reserve (RIR), nicht die Zahl. ${RIR_TEXT}</li></ul>`;
function viewPlan() {
  const at = planAt(), { phase: p, unit } = at, items = planItems(at), running = p === state.phase && !state.block_finished;
  const cut = items.some((it) => it.sets_today !== undefined && it.sets_today !== it.sets);
  const short = [abbr(items.map((it) => it.name).join(" ")), items.some((it) => it.per_hand && it.target_min !== null) && "2\u00a0× vor dem Gewicht = pro Hantel"].filter(Boolean).join(", ");
  return `<header class="field"><h1 tabindex="-1">12-Wochen-Plan</h1>
      ${seg("Phase", "", [1, 2, 3].map((n) => segButton(`data-phase="${n}"`, n === p, `Phase ${n}`, n === state.phase && !state.block_finished ? "<b>jetzt</b>" : `Wochen ${n * 4 - 3}–${n * 4}`)))}
      ${phaseLine(p, cut)}</header>
    ${unitSeg("plan-unit", unit, running, "stay")}
    <h2 class="unit-title" id="unit">${esc(state.units.find((u) => u.id === unit).name)} <span class="muted">${unit === "C_home" ? "statt Einheit C" : UNIT_DAY[unit]}</span></h2>
    ${items.length ? `<p class="muted small">${unit === "C_home" ? "Nur mit Körpergewicht. " : ""}Antippen: Bewegung, worauf achten, Reserve, Pause.</p>
    ${checklist("warmup", { ...at, items })}
    <ul class="list">${items.map((it) => itemRow(it, it.sets_today)).join("")}</ul>
    ${short ? `<p class="muted small">${short}</p>` : ""}
    ${checklist("cooldown", { ...at, items })}${AFTERWARDS}` : `<p>Keine Übungen in dieser Einheit.</p>`}
    ${fold("progress", "<h2>Wann steigern?</h2>", PROGRESS)}`;
}

// ---------- Übungen ----------
function exerciseEntry(it) {
  const summary = scenes[key(it)]?.lead, trains = muscles[key(it)]?.[1];
  const inner = `${img(it, "thumb")}<span class="grow"><span class="name">${esc(it.name)}</span>${trains ? `<br><span class="meta">${esc(trains)}</span>` : ""}${summary ? `<span class="small about-ex">${esc(summary)}</span>` : ""}</span>`;
  return `<li>${points(it) ? `<button type="button" class="rowbtn" ${opens(it)} aria-haspopup="dialog">${inner}<span class="sr-only">, Bewegung und Technik</span></button>` : inner}</li>`;
}
/** All exercises by muscle group; one without a known pictogram (added through MCP) comes last. */
function viewExercises() {
  const byGroup = Object.entries({ ...groups, other: "Weitere Übungen" })
    .map(([id, title]) => ({ id, title, list: exercises.filter((it) => (muscles[key(it)]?.[0] ?? "other") === id) })).filter((g) => g.list.length);
  const chosen = byGroup.some((g) => g.id === ui.group) ? ui.group : null;
  const chip = (id, title) => `<button class="chip ${id === chosen ? "on" : ""}" data-group="${id ?? ""}" aria-pressed="${id === chosen}">${esc(title)}</button>`;
  return `<header class="field"><h1 tabindex="-1">Übungen</h1>
      <p class="sub">${exercises.length} Übungen. Antippen zeigt Bewegung und Technik.</p>
      <div class="chips" role="group" aria-label="Muskelgruppe">${chip(null, "Alle")}${byGroup.map((g) => chip(g.id, shortGroups[g.id] ?? "Weitere")).join("")}</div></header>
    ${byGroup.filter((g) => !chosen || g.id === chosen).map((g) => `<h2>${esc(g.title)} <span class="muted">${g.list.length}</span></h2><ul class="list exercises">${g.list.map(exerciseEntry).join("")}</ul>`).join("")}
    <p class="muted small">${abbr(exercises.map((it) => it.name).join(" "))}.</p>`;
}

// ---------- Worauf achten ----------
const $technique = document.getElementById("technique");
const adviceList = (a) => (a ? `<dl class="advice"><div><dt>Häufiger Fehler</dt><dd><b>${esc(a[0])}</b> ${esc(a[1])}</dd></div>
    <div><dt>Leichter</dt><dd>${esc(a[2])}</dd></div>${a[3] ? `<div class="stop"><dt>Stopp-Zeichen</dt><dd>${esc(a[3])}</dd></div>` : ""}</dl>` : "");
/** What the plan says about this exercise: the cue of the card, the amount and how hard. */
function inPlan(it) {
  const sets = it.sets_today ?? it.sets, target = targetText(it), later = target !== (it.target ?? ""); // the note is part of the target
  const notes = [!later && variant(it), !hasRir(it) && it.rir].filter(Boolean).join(", ");
  const facts = [["Ziel", target], ["RIR", hasRir(it) && it.rir], ["Pause", it.rest]].filter(([, v]) => v);
  const explained = [/^max\. − 2$/.test(it.reps ?? "") && "max. − 2: zwei Wiederholungen weniger, als du maximal schaffst.", /^0 →/.test(target) && "0 →: ohne Gewicht beginnen, dann steigern.",
    it.per_hand && /2 ×/.test(target) && "2\u00a0× vor dem Gewicht: pro Hantel.", abbr([it.name, it.cue, notes].join(" "))].filter(Boolean);
  return `<section class="inplan"><h2>In deinem Plan <span class="muted">Phase ${it.phase}, ${esc(state.units.find((u) => u.id === it.unit)?.name)}</span></h2>
    ${it.cue ? `<p>${esc(it.cue)}</p>` : ""}
    <p class="dose">${bigDose(it, sets)}${notes ? ` <span class="muted">${esc(notes)}</span>` : ""}</p>
    ${sets !== it.sets ? `<p class="small muted">Entlastung, sonst ${it.sets} Sätze.</p>` : ""}
    <dl class="facts">${facts.map(([t, v]) => `<div><dt>${t === "RIR" ? rirButton() : t}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
    ${hasRir(it) ? `<p class="small" data-rir ${ui.open.has("rir") ? "" : "hidden"}>${RIR_TEXT}</p>` : ""}
    ${explained.length ? `<p class="small muted">${explained.map(esc).join(" ")}</p>` : ""}</section>`;
}
const $body = document.getElementById("technique-body");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let shownItem = null; // the plan item in the technique view: { id, ids, moved }, with the rows it can go on to
let player = null, still = false; // the moving figure; still: nothing moves until the user asks for it
/** The figure, and below it what it can show: the whole movement and each technique point, with its mistake for screen readers. */
function moving(name) {
  const { lead, cues } = scenes[name];
  const row = (id, dot, what, how, wrong) => `<button type="button" class="point" data-point="${id}" aria-pressed="false"><span class="dot">${dot}</span><span class="grow"><b>${esc(what)}</b><span>${esc(how)}</span>${wrong ? `<span class="sr-only">Nicht so: ${esc(wrong)}</span>` : ""}</span></button>`;
  return `<div class="tech"><div class="stage"><div class="screen"><img src="${figureUrl(name, unitOnScreen(), true)}" alt=""><div class="figure" aria-hidden="true"></div><span class="view" aria-hidden="true"></span></div>
      <div class="stage-foot"><p aria-hidden="true"></p><button type="button" class="iconbtn" data-motion></button></div></div>
    <div class="points" role="group" aria-label="Was die Figur zeigt">${row("", icon("play"), "Ganze Bewegung", lead)}
      <ol>${focus[name].map(({ say: [what, how] }, i) => `<li>${row(i, i + 1, what, how, cues[i].wrong?.[2])}</li>`).join("")}</ol></div></div>`;
}
/** Shows point i or the whole movement (null). Standing still, the whole movement is the picture with all the numbers. */
function showPoint(i, play = !still) {
  player.show(i, play);
  $body.querySelectorAll("[data-point]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.point === String(i ?? "")));
  showMotion();
}
function showMotion() {
  const button = $body.querySelector("[data-motion]"), overview = player.cue === null && !player.playing;
  button.innerHTML = icon(player.playing ? "pause" : "play");
  button.setAttribute("aria-label", player.playing ? "Bewegung anhalten" : "Bewegung abspielen");
  $body.querySelector(".stage").classList.toggle("overview", overview);
  if (player.cue === null) $body.querySelector('[data-point=""]').setAttribute("aria-pressed", !overview); // all points at once: none is chosen
  if (player.cue === null) $body.querySelector(".stage-foot p").textContent = overview ? "Alle Punkte auf einen Blick" : "Tippe auf einen Punkt, die Figur zeigt ihn.";
}
function startPlayer(name) {
  player?.pause();
  player = null;
  const host = $body.querySelector(".figure");
  if (!host) return;
  $technique.style.setProperty("--head", `${$body.querySelector(".dialog-head").offsetHeight}px`); // a long name takes two lines
  player = createPlayer(host, name, onField(unitOnScreen()), ({ label, bad, text }) => {
    const p = $body.querySelector(".stage-foot p");
    $body.querySelector(".stage .view").textContent = label;
    p.className = text ? (bad ? "wrong" : "right") : "";
    if (text) p.innerHTML = `${icon(bad ? "close" : "check")}<span>${bad ? "<b>Nicht so:</b> " : ""}${esc(text)}</span>`;
  });
  showPoint(null);
}
function fillTechnique(name, title, it) {
  const trains = muscles[name]?.[1], known = focus[name], at = shownItem ? shownItem.ids.indexOf(shownItem.id) : -1;
  const step = (to, text, inner) => { const x = plan.items.find((p) => p.id === shownItem.ids[to]); return `<button type="button" class="btn small" data-step-to="${to}" ${x ? `aria-label="${text}: ${esc(x.name)}"` : "disabled"}>${inner}</button>`; };
  $body.innerHTML = `<div class="row field dialog-head"><h1 class="grow" id="technique-title">${esc(title)}</h1>
      <button type="button" class="iconbtn" data-close aria-label="Schließen">${icon("close")}</button></div>
    ${known ? moving(name) : `${it?.image ? img(it, "tech-img") : ""}<p class="muted small">Für diese Übung gibt es noch keine Technikpunkte und keine Bewegung.</p>`}
    ${it?.phase ? inPlan(it) : ""}
    ${adviceList(advice[name])}
    ${trains ? `<p class="muted small">Trainiert: ${esc(trains)}</p>` : ""}
    <div class="dialog-foot">${shownItem?.ids.length > 1 ? `${step(at - 1, "Vorige", `${icon("left")} Vorige`)}<span class="muted small">${at + 1} von ${shownItem.ids.length}</span>${step(at + 1, "Nächste", `Nächste ${icon("right")}`)}` : ""}</div>`;
  $technique.scrollTop = 0;
}
/** A dialog outside #app: the weight form underneath keeps what has been typed. */
function openTechnique(name, title, it, ids) {
  shownItem = it ? { id: it.id, ids, moved: false } : null;
  still = calm.matches;
  fillTechnique(name, title, it);
  $technique.showModal();
  history.pushState({ ...history.state, technique: true }, "");
  startPlayer(name);
  $technique.scrollTop = 0;
}
/** A row of the plan: the other rows of its list are one tap away. */
function openItem(row) {
  const it = plan.items.find((p) => p.id === Number(row.dataset.item));
  if (it) openTechnique(key(it), it.name, it, [...row.closest("ul").querySelectorAll("[data-item]")].map((el) => Number(el.dataset.item)));
}
function stepTechnique(button) {
  const back = Number(button.dataset.stepTo) < shownItem.ids.indexOf(shownItem.id), it = plan.items.find((p) => p.id === shownItem.ids[button.dataset.stepTo]);
  Object.assign(shownItem, { id: it.id, moved: true });
  fillTechnique(key(it), it.name, it);
  startPlayer(key(it));
  const buttons = [...$body.querySelectorAll("[data-step-to]")];
  (back ? buttons : buttons.reverse()).find((b) => !b.disabled)?.focus({ preventScroll: true });
  document.getElementById("technique-status").textContent = `${it.name}, ${shownItem.ids.indexOf(it.id) + 1} von ${shownItem.ids.length}`;
}
$technique.addEventListener("click", (e) => {
  const point = e.target.closest("[data-point]"), motion = e.target.closest("[data-motion]"), step = e.target.closest("[data-step-to]"), rir = e.target.closest("[data-toggle]");
  if (point) { // the point that is already shown leads back to the whole movement
    const i = point.dataset.point === "" || point.getAttribute("aria-pressed") === "true" ? null : Number(point.dataset.point);
    showPoint(i);
    point.scrollIntoView({ block: "nearest" });
    $body.querySelector(".stage").scrollIntoView({ block: "nearest" }); // where it does not stay in view by itself
  }
  else if (motion) {
    if (player.playing) player.pause(); else if (still) { still = false; showPoint(player.cue); } else player.play();
    showMotion();
  }
  else if (step) stepTechnique(step);
  else if (rir) {
    const open = !ui.open.has("rir");
    ui.open[open ? "add" : "delete"]("rir");
    rir.setAttribute("aria-expanded", open); $body.querySelector("[data-rir]").hidden = !open;
  }
  else if (e.target === $technique || e.target.closest("[data-close]")) $technique.close();
});
$technique.addEventListener("close", () => {
  player?.pause();
  player = null;
  document.getElementById("technique-status").textContent = "";
  if (shownItem?.moved) $app.querySelector(`[data-item="${shownItem.id}"]`)?.focus(); // back in the list where the user got to
});

// ---------- render & events ----------
/** What identifies a control across a re-render. */
const focusKey = (el) => el.dataset.focus ?? (el.name ? `name:${el.name}` : JSON.stringify(el.dataset));
const FOCUSABLE = "button, input, summary, a";
let shown = null;
/** The one way back, from the plan, the exercises and a past session. In a training it also shows the running rest. */
function renderReturn() {
  const training = !!state?.active_session, button = $return.firstElementChild;
  $return.hidden = !state || (ui.page === "today" && !ui.past);
  if (button.dataset.training === String(training)) return;
  button.dataset.training = training;
  button.setAttribute("aria-label", training ? "Zurück zum Training" : "Zurück zu Heute");
  button.innerHTML = `${icon("left")} ${training ? 'Training <span class="clock" data-back-rest></span>' : "Heute"}`;
}
/** Keyboard focus stays clear of what is stuck to the bottom of the screen, however high that is right now. */
const covered = new ResizeObserver(([e]) => document.documentElement.style.setProperty("--covered", `${e.target.offsetHeight}px`));
function render(quiet) {
  renderReturn();
  if (!state) { if (problem) $app.innerHTML = viewLoadError(); return; }
  const s = state.active_session, active = document.activeElement;
  const had = $app.contains(active) ? { key: active.matches("summary") ? active.parentElement.dataset.fold : focusKey(active), at: active.selectionStart } : null;
  const [title, body] = ui.page === "plan" ? ["Plan", viewPlan()] : ui.page === "exercises" ? ["Übungen", viewExercises()]
    : ui.past ? [ui.past.unit_name, viewPast(ui.past)] : s ? [s.items[ui.index ?? firstOpen(s)]?.name ?? "Übersicht", viewSession(s)] : ui.finished ? ["Geschafft", viewFinished(ui.finished)] : ["Heute", viewToday()];
  store.set("place", s && { session: s.id, index: ui.index, from: ui.from });
  if (quiet && body === shown) return;
  const colour = FIELDS[unitOnScreen()];
  document.documentElement.style.setProperty("--field", colour);
  document.querySelector("meta[name=theme-color]").content = colour;
  $app.innerHTML = shown = body;
  covered.disconnect();
  const bottom = $app.querySelector(".bar");
  if (bottom) covered.observe(bottom);
  document.title = `${title} – Trainingsplan`;
  tick();
  if (ui.error) showError();
  // The pressed button is gone with the old markup: keep the keyboard and the screen reader where they were, or start at the new heading.
  const heading = $app.querySelector("h1");
  if (ui.toHeading) { ui.toHeading = false; heading?.focus({ preventScroll: true }); }
  else if (had && !ui.error?.field) {
    const same = [...$app.querySelectorAll(FOCUSABLE)].find((el) => (el.matches("summary") ? el.parentElement.dataset.fold : focusKey(el)) === had.key && !el.disabled);
    (same ?? heading)?.focus({ preventScroll: true });
    if (same && had.at !== null && had.at !== undefined) same.setSelectionRange?.(had.at, had.at);
  }
}
const viewLoadError = () => (problem === "login" ? `<h1 tabindex="-1">Nicht angemeldet.</h1><p>Die Anmeldung hat nicht geklappt.</p><a class="btn primary" href="/?login">Nochmal versuchen</a>`
  : problem === "server" ? `<h1 tabindex="-1">Der Server antwortet gerade nicht.</h1><p>Das liegt nicht an deinem Empfang. Bitte in ein paar Minuten nochmal versuchen.</p><button class="btn primary" data-reload>Nochmal versuchen</button>`
  : `<h1 tabindex="-1">Keine Verbindung.</h1>
  <p>Beim ersten Öffnen braucht die App einmal Internet. Sobald du wieder Empfang hast, geht es weiter.</p>
  <button class="btn primary" data-reload>Nochmal versuchen</button>`);

/** Empty = no weight; anything but one plain number is an error, never a guess. */
function parseKg(v) {
  const s = String(v).trim();
  if (!s) return null;
  const m = /^(\d+(?:[.,]\d+)?)\s*(?:kg)?$/i.exec(s);
  const fail = (text) => { throw Object.assign(new Error(text), { field: "weight" }); };
  if (!m) fail("Gewicht bitte als einzelne Zahl eingeben, z. B. 57,5.");
  const n = Number(m[1].replace(",", "."));
  if (n > 1000) fail("Höchstens 1000 kg. Ist eine Ziffer zu viel dabei?");
  return n;
}
let confirmed = null; // "item:weight" that has been asked about
/** A weight far above the usual one is probably a typo: ask once, saving again confirms it. */
function checkWeight(it, w) {
  const usual = Math.max(it.current_weight ?? 0, it.target_max ?? 0), id = `${it.id}:${w}`;
  if (!w || !usual || w <= usual * 1.5 || w <= usual + 10 || confirmed === id) return;
  confirmed = id;
  throw Object.assign(new Error(`${kg(w)} kg? ${it.current_weight ? `Zuletzt waren es ${kg(it.current_weight)} kg` : `Das Ziel ist ${it.target}`}. Wenn es stimmt, einfach nochmal tippen.`), { field: "weight" });
}
const goto = (i) => { ui.index = i; ui.toHeading = true; scrollTo(0, 0); };
/** Is this still the running session? It may have been ended elsewhere while its form was open. */
const running = (s) => state.active_session?.id === realId(s.id);

/** Save an exercise as done or skipped, or remove its entry ("open"). */
function logItem(itemId, status) {
  const s = state.active_session, at = s.items.findIndex((x) => x.id === itemId), it = s.items[at];
  const typed = drafts[draftKey(s, it)], e = entry(s, it), body = { plan_item_id: itemId, status, note: it.log?.note };
  if (status === "done") {
    const weight = parseKg(e.weight);
    checkWeight(it, weight);
    Object.assign(body, { weight_kg: weight, reps: repsText(e.reps), rir: e.rir.trim() });
  }
  dropDraft(s, itemId);
  change({ type: "log", session: s.id, name: it.name, entry: body });
  if (!running(s)) return;
  const saved = weightText(it, body.weight_kg), what = status === "open" ? "Eintrag zurückgesetzt" : status === "skipped" ? "übersprungen" : `gespeichert${saved ? ` (${saved})` : ""}`;
  ui.undo = { itemId, log: it.log, typed, text: `${it.name}: ${what}.` };
  if (status !== "open") { // go on to the next exercise
    const next = state.active_session.items.findIndex((x, i) => i > at && !x.log);
    goto(next === -1 ? firstOpen(state.active_session) : next);
    const now = state.active_session.items[ui.index];
    say(`${ui.undo.text} ${now ? `Weiter mit ${now.name}, ${ui.index + 1} von ${state.active_session.items.length}.` : "Alle Übungen erledigt."}`);
  } else say(ui.undo.text);
}
function undo() {
  const { itemId, log, typed } = ui.undo, s = state.active_session;
  change({ type: "log", session: s.id, name: s.items.find((x) => x.id === itemId)?.name, entry: log ? { plan_item_id: itemId, status: log.status, weight_kg: log.weight_kg, reps: log.reps, rir: log.rir, note: log.note } : { plan_item_id: itemId, status: "open" } });
  if (!running(s)) return;
  if (typed) { drafts[`${state.active_session.id}:${itemId}`] = typed; store.set("drafts", drafts); }
  ui.undo = null;
  goto(s.items.findIndex((x) => x.id === itemId));
  say("Rückgängig gemacht.");
}
async function openPast(id) {
  const asked = ui.asked = { id }; // so that a late answer does not take the user away from something else
  clearError();
  render(); say("Lädt …");
  $app.classList.add("busy");
  let session, failed;
  try { session = await pastSession(id); } catch (e) { failed = e; }
  $app.classList.remove("busy");
  if (ui.asked !== asked) return;
  ui.asked = null;
  if (failed) {
    render();
    ui.error = failed.status === 404 ? { text: "Diese Einheit gibt es nicht mehr." } : { text: "Keine Verbindung. Diese Einheit ist nicht auf dem Handy gespeichert.", retry: () => openPast(id) };
    ui.error.past = realId(id);
    return showError();
  }
  ui.back = { y: scrollY, id };
  ui.past = session; ui.toHeading = true;
  history.pushState({ ...here(), past: true }, "");
  render(); scrollTo(0, 0);
}
const onScreen = () => state.active_session.items[ui.index];
function changeWeight(value) {
  const s = state.active_session, it = onScreen();
  setDraft(s, it, { weight: value });
  const ramp = $app.querySelector("[data-ramp]");
  if (ramp) ramp.innerHTML = rampHtml(s, it);
}
function tapSet(i) {
  const s = state.active_session, it = onScreen(), sets = setsOf(s, it), { top, step } = repRange(it);
  if (sets[i] === null) { sets[i] = top; startRest(it); }
  else sets[i] = sets[i] > step ? sets[i] - step : null;
  setDraft(s, it, { reps: sets });
  render();
}

// ---------- pages and the back gesture ----------
// Heute, or the running training, is the bottom entry of the browser history. The overview of a training, a page to look something up,
// a past session and the technique view each lie on top as one entry, so "back" always closes just what was opened last.
const here = () => history.state ?? {};
/** Take layers off the current entry that are not on screen (any more). */
function drop(...layers) {
  const left = Object.entries(here()).filter(([name]) => !layers.includes(name));
  history.replaceState(left.length ? Object.fromEntries(left) : null, "");
}
history.scrollRestoration = "manual";
if (here().page) ui.page = here().page; // reloaded there
if (here().past || here().technique) drop("past", "technique");
function showPage(page) {
  const before = ui.page;
  ui.scroll[before] = scrollY;
  ui.unit = state?.suggested_unit ?? null; ui.week = null; // a unit only looked at is not the one to start later
  ui.page = page; ui.past = ui.finished = ui.back = ui.asked = ui.error = null;
  ui.toHeading = true;
  render(); scrollTo(0, ui.scroll[page] ?? 0);
  if (page === "today") $app.querySelector(`[data-page="${before}"]`)?.focus({ preventScroll: true }); // where it was opened
}
function openPage(page) {
  showPage(page);
  history.pushState({ ...here(), page }, "");
}
/** Back to Heute or to the overview of the training, where the user left it. */
function leavePast() {
  const { y = 0, id } = ui.back ?? {};
  ui.past = ui.finished = ui.back = ui.error = null;
  const row = () => id && $app.querySelector(`[data-past="${realId(id)}"]`);
  ui.toHeading = true;
  render(); scrollTo(0, y);
  row()?.focus({ preventScroll: true });
}
/** The overview has been left for an exercise, or with the end of the training: its entry in the history goes too. */
function closeOverview() {
  ui.from = null;
  if (here().overview) history.back();
}
addEventListener("popstate", () => {
  const h = here(), s = state?.active_session;
  if ($technique.open && !h.technique) $technique.close();
  if (h.technique) drop("technique"); // "forward" does not open it again
  if ((h.page ?? "today") !== ui.page) showPage(h.page ?? "today");
  if (ui.past && !h.past) leavePast();
  else if (h.past && !ui.past) drop("past");
  if (ui.from && !h.overview) {
    const { index, y } = ui.from;
    ui.from = null;
    if (s && ui.index === s.items.length) { goto(index); render(); scrollTo(0, y); }
  } else if (h.overview && !ui.from) { // "forward"
    if (!s) drop("overview");
    else if (ui.page === "today") { ui.from = { index: ui.index, y: scrollY }; goto(s.items.length); render(); }
  }
});
$technique.addEventListener("close", () => { if (here().technique) history.back(); });

$return.addEventListener("click", () => {
  ui.savedAt = Date.now(); // the second half of a double tap must not hit "Erledigt", which is in the same place
  if (ui.past) leavePast(); else showPage("today");
  if (here().past || here().page) history.back();
});
$app.addEventListener("submit", (e) => {
  const form = e.target.closest("form[data-log]");
  if (!form) return;
  e.preventDefault();
  save(() => logItem(Number(form.dataset.log), "done"));
});
$app.addEventListener("input", (e) => {
  if (!e.target.closest("form[data-log]")) return;
  if (ui.error) clearError();
  if (e.target.name === "weight") changeWeight(e.target.value);
  else setDraft(state.active_session, onScreen(), { [e.target.name]: e.target.value });
});
$app.addEventListener("toggle", (e) => {
  const id = e.target.dataset?.fold;
  if (!id) return;
  if (ui.page === "plan" && e.target.open && !ui.open.has(id)) e.target.scrollIntoView({ block: "nearest" }); // opened just now, not by a re-render
  ui.open[e.target.open ? "add" : "delete"](id);
}, true);
$app.addEventListener("click", (e) => {
  const t = e.target.closest("button");
  if (!t) return;
  const d = t.dataset;
  if (d.item) openItem(t);
  else if (d.technique) openTechnique(d.technique, d.title);
  else if (d.toggle) { ui.open[ui.open.has(d.toggle) ? "delete" : "add"](d.toggle); render(); }
  else if (d.unit) { ui.unit = d.unit; render(); say(`${state.units.find((u) => u.id === d.unit).name}, ${plan.items.filter((p) => p.phase === state.phase && p.unit === d.unit).length} Übungen`); }
  else if ("weekctl" in d) { ui.week = ui.week !== null ? null : state.block_finished ? 1 : state.week; render(); }
  else if (d.pick) { ui.week = Number(d.pick); render(); say(`Planwoche ${ui.week}, noch nicht übernommen`); }
  else if (d.group !== undefined) { ui.group = d.group || null; render(); }
  else if (d.phase) { ui.planPhase = Number(d.phase) === planNow().phase ? null : Number(d.phase); render(); say(`Phase ${d.phase}: ${PHASE_NAMES[d.phase]}`); }
  else if (d.planUnit) {
    ui.planUnit = d.planUnit; render(); say(`${state.units.find((u) => u.id === d.planUnit).name}, ${planItems(planAt()).length} Übungen`);
    const title = document.getElementById("unit"); // further down in the list: start the new one at its top
    if (title.getBoundingClientRect().top < parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)) title.scrollIntoView();
  }
  else if (d.go !== undefined) {
    const to = Number(d.go), overview = to === state.active_session.items.length;
    ui.error = ui.undo = null;
    if (overview && !ui.from) { ui.from = { index: ui.index, y: scrollY }; history.pushState({ overview: true }, ""); }
    goto(to);
    if (!overview) closeOverview();
    render();
  }
  else if (d.page) openPage(d.page);
  else if (d.set !== undefined) tapSet(Number(d.set));
  else if (d.up) { clearError(); changeWeight(d.up); render(); }
  else if ("restStop" in d) { stopRest(); tick(); $app.querySelector("h1")?.focus({ preventScroll: true }); }
  else if (d.step) {
    const field = t.closest(".weight").querySelector("input");
    clearError();
    try { field.value = kg(Math.max(0, (parseKg(field.value) ?? 0) + Number(d.step))); changeWeight(field.value); }
    catch (err) { ui.error = { text: err.message, field: err.field }; showError(); }
  }
  else if ("retry" in d) ui.error.retry();
  else if ("reload" in d) syncNow();
  else if (d.week) save(() => {
    change({ type: "week", week: Number(d.week) });
    ui.week = null; ui.toHeading = true;
    say(`Jetzt Woche ${state.week}, Phase ${state.phase}.`);
  });
  else if ("install" in d) { ui.install.prompt(); ui.install = null; render(); }
  else if (d.past) openPast(d.past);
  else if ("back" in d) leavePast(); // "Fertig"
  else if ("other" in d) {
    const { id } = state.active_session, typed = Object.keys(drafts).some((k) => k.startsWith(`${id}:`));
    if (!typed || confirm("Andere Einheit wählen? Was du hier eingetippt hast, geht verloren.")) save(() => { change({ type: "delete", session: id }); closeOverview(); goto(null); });
  }
  else if ("start" in d) save(() => { change({ type: "start", unit: ui.unit, week: state.week }); goto(null); });
  else if (d.skip) save(() => logItem(Number(d.skip), "skipped"));
  else if (d.reset) save(() => logItem(Number(d.reset), "open"));
  else if ("undo" in d) save(undo);
  else if ("reopen" in d) save(() => {
    const detail = ui.past ?? ui.finished;
    ui.past = ui.finished = ui.back = null;
    if (here().past) history.back();
    change({ type: "reopen", session: detail.id, detail });
    goto(detail.items.length);
  });
  else if ("finish" in d) save(() => {
    const { id } = state.active_session;
    ui.unit = null;
    change({ type: "finish", session: id });
    ui.finished = finished[realId(id)] ?? null; closeOverview(); goto(null);
  });
  else if ("abort" in d && confirm("Training abbrechen? Die Einträge dieser Einheit werden gelöscht.")) save(() => { change({ type: "delete", session: state.active_session.id }); closeOverview(); goto(null); });
});
$app.addEventListener("click", (e) => {
  if (!e.target.closest("[data-logout]")) return;
  const n = waiting();
  if (!navigator.onLine) { e.preventDefault(); ui.error = { text: "Abmelden geht nur mit Verbindung." }; showError(); }
  else if (n && !confirm(`${n === 1 ? "Ein Eintrag ist" : `${n} Einträge sind`} noch nicht übertragen und ${n === 1 ? "geht" : "gehen"} beim Abmelden verloren. Trotzdem abmelden?`)) e.preventDefault();
  else forget();
});

// ---------- app: resuming, installing, updating ----------
// The installed app is resumed from memory, possibly days later: catch up when it becomes visible.
let outdated = false;
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") return;
  if (outdated && !typing() && !$technique.open) return location.reload();
  tick();
  navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {});
  refresh(); // it may be another day
  syncNow();
});
addEventListener("online", syncNow);

addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); ui.install = e; refresh(); });
addEventListener("appinstalled", () => { ui.install = null; refresh(); });
if (installed) navigator.storage?.persist?.().catch(() => {}); // entries that wait for a connection should not be cleaned up

// Not on localhost: there every change of a file should show at once. To try it locally open 127.0.0.1 instead.
if ("serviceWorker" in navigator && location.hostname !== "localhost") {
  let controlled = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => { outdated = controlled; controlled = true; }); // the first one is no update
  navigator.serviceWorker.register("/sw.js").catch(() => {}); // offline, or not logged in: next time
}

// "/?login" is the address the service worker leaves alone, so that Access can show its login page.
const returned = new URLSearchParams(location.search).has("login");
if (returned) history.replaceState(null, "", "/");
try { refresh(); } catch { state = null; } // stored by an older version and not usable any more: wait for the server
syncNow();
