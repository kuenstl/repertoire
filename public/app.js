// Trainingsplan – single-page app, no dependencies.
import advice from "./advice.js";
import focus from "./focus.js";
import muscles, { groups } from "./muscles.js";
import { add, current, forget, realId, sync, waiting } from "./store.js";
import videos from "./videos.js";

const $app = document.getElementById("app"), $net = document.getElementById("net");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const kg = (n) => (n === null || n === undefined ? "" : String(Math.round(n * 100) / 100).replace(".", ","));
const dateDe = (d) => new Date(d + "T12:00:00").toLocaleDateString("de-AT", { weekday: "short", day: "numeric", month: "numeric" });
const UNIT_DAY = { A: "Dienstag", B: "Donnerstag", C: "Sonntag", C_home: "Sonntag, zuhause" };

const ui = { tab: "today", unit: null, index: null, planPhase: null, group: null, error: null, session: null, changedAt: 0 };
const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
let state = null, plan = null, exercises = null;

/** Everything the user changes goes through here: it is on screen at once and is sent when there is a connection. */
function change(c) {
  ui.error = null; ui.changedAt = Date.now();
  add(c);
  apply(current());
  syncNow();
}
/** The next exercise appears at once, with its buttons in the same place: the second half of a double tap must not hit it. */
const doubleTap = () => Date.now() - ui.changedAt < 500;

let retry = 0, problem = null;
async function syncNow() {
  clearTimeout(retry);
  const result = await sync();
  problem = result.problem;
  for (const r of result.refused) ui.error = r.gone ? "Diese Einheit gibt es nicht mehr." : `${r.name ?? "Eintrag"} wurde nicht gespeichert: ${r.message}`;
  if (!state && problem === "login" && !returned) return location.replace("/?login");
  if (result.refused.length && typing()) showError();
  refresh();
  if (!state && problem) $app.innerHTML = `<p class="error" role="alert">${problem === "login" ? 'Anmeldung hat nicht geklappt. <a href="/?login">Nochmal versuchen</a>' : "Keine Verbindung. Beim ersten Öffnen braucht die App einmal Internet."}</p>`;
  clearTimeout(retry);
  if (problem === "offline") retry = setTimeout(() => { if (document.visibilityState === "visible") syncNow(); }, 15_000);
}
/** Is somebody filling in the form? Then nothing may be redrawn underneath. */
const typing = () => [...$app.querySelectorAll("form[data-log] input")].some((i) => i.value !== i.defaultValue || i === document.activeElement);
/** Show what is known by now, without disturbing anybody. */
function refresh() {
  renderNet();
  if (typing()) return;
  const data = current();
  if (!data) return;
  apply(data);
  render(true);
}
/** Show ui.error without re-rendering, so that typed values survive. */
function showError() {
  $app.querySelector(":scope > .error")?.remove();
  $app.insertAdjacentHTML("afterbegin", errorHtml());
  $app.firstElementChild.scrollIntoView({ block: "center" });
}
const errorHtml = () => (ui.error ? `<p class="error" role="alert">${esc(ui.error)}</p>` : "");
function apply(data) {
  if (state && state.today !== data.state.today) ui.unit = null; // new day, new suggestion
  ({ state, plan, exercises } = data);
  const session = state.active_session?.id ?? null;
  if (realId(ui.session) !== session) ui.index = null;
  ui.session = session;
  ui.unit ??= state.suggested_unit;
  ui.planPhase ??= state.phase;
}

// ---------- pieces ----------
const img = (it, cls) => (it.image ? `<img class="${cls}" src="/img/${esc(it.image)}" alt="" loading="lazy" width="144" height="144">` : `<span class="${cls}"></span>`);
/** Name of the pictogram: the key of everything that is written or generated per exercise (focus, advice, videos, muscles). */
const key = (it) => String(it.image ?? "").replace(/\.svg$/, "");
/** Numbered technique points for the item's pictogram, if there are any. */
const points = (it) => focus[key(it)];
/** Attributes of a button that opens the technique view, with the video running if asked for. */
const opens = (it, play) => `data-technique="${esc(key(it))}" data-title="${esc(it.name)}"${play ? " data-play" : ""}`;
/** Pictogram that opens the technique view. */
const picto = (it, cls) => (points(it) ? `<button type="button" class="picto" ${opens(it)} aria-label="${esc(it.name)}: worauf achten">${img(it, cls)}</button>` : img(it, cls));
const dose = (it, sets = it.sets) => (sets ? `${sets} × ${esc(it.reps)}` : esc(it.reps ?? ""));
const weightText = (it, w) => (w === null || w === undefined ? null : `${it.per_hand ? "2 × " : ""}${kg(w)} kg`);

function itemRow(it, right) {
  return `<li><span class="label">${esc(it.label)}</span>${picto(it, "thumb")}
    <span class="grow"><span class="name">${esc(it.name)}</span><br><span class="meta">${dose(it, it.sets_today ?? it.sets)}${it.target ? " · " + esc(it.target) : ""}</span></span>
    ${right ? `<span class="right">${right}</span>` : ""}</li>`;
}
function checklist(title, unit) {
  const rows = plan.items.filter((p) => p.phase === 0 && p.unit === unit);
  return `<details><summary>${title}</summary><ul class="list">${rows.map((it) =>
    `<li>${picto(it, "thumb")}<span class="grow"><span class="name">${esc(it.name)}</span><br><span class="meta">${esc(it.cue)}</span></span><span class="right"><b>${esc(it.reps)}</b></span></li>`).join("")}</ul>
    ${unit === "warmup" ? `<p class="small muted">Dann Aufwärmsätze vor der ersten Hauptübung: leer × 8 → 50 % × 6 → 70 % × 4 → 85 % × 2. Vor der zweiten reichen 1–2.</p>` : ""}</details>`;
}
const demoNote = () => (state.account.demo ? `<p class="hint"><b>Demo mit Beispieldaten.</b> Alles ausprobieren ist erlaubt: Einträge sehen alle Besucher, und jede Nacht wird zurückgesetzt.</p>` : "");
const accountLine = () => (state.account.email ? `<p class="muted small account">Angemeldet als ${esc(state.account.email)} · <a href="/cdn-cgi/access/logout" data-logout>Abmelden</a></p>` : "");
/** Installing: Android and desktop browsers offer it to the page, on the iPhone it is in the share menu. */
const installLine = () => (installed ? "" : ui.install ? `<button type="button" class="btn install" data-install>App installieren</button>`
  : navigator.standalone === false ? `<p class="muted small install">Als App installieren: im Browser auf Teilen, dann „Zum Home-Bildschirm“.</p>` : "");
const header = () => `<p class="eyebrow">Phase ${state.phase} · ${esc(state.phase_name)}</p>`;

// ---------- Heute ----------
function viewToday() {
  const items = plan.items.filter((p) => p.phase === state.phase && p.unit === ui.unit);
  const done = new Set(state.done_units);
  return `${demoNote()}${header()}
    <div class="row"><h1 class="grow">Woche ${state.week} <span class="muted">/ 12</span></h1>
      <div class="weekctl" aria-label="Woche ändern"><button data-week="${state.week - 1}" aria-label="Eine Woche zurück" ${state.week <= 1 ? "disabled" : ""}>−</button><button data-week="${state.week + 1}" aria-label="Eine Woche vor" ${state.week >= 12 ? "disabled" : ""}>+</button></div></div>
    <p class="muted small">${dateDe(state.today)}</p>
    ${state.hint ? `<p class="hint">${esc(state.hint)}</p>` : ""}
    <h2>Einheit</h2>
    <div class="chips">${state.units.map((u) => `<button class="chip ${u.id === ui.unit ? "on" : ""}" data-unit="${u.id}" aria-pressed="${u.id === ui.unit}">${esc(u.name.replace("Einheit ", ""))}${done.has(u.id) ? '<span class="tick" aria-label="diese Woche erledigt">✓</span>' : ""}</button>`).join("")}</div>
    <p class="muted small">${esc(UNIT_DAY[ui.unit])}${done.has(ui.unit) ? " · diese Woche schon erledigt" : ""}</p>
    <button class="btn primary" data-start>Heute starten</button>
    <h2>${items.length} Übungen</h2>
    <div class="card"><ul class="list">${items.map((it) => itemRow(it, it.current_weight !== null ? `<b>${weightText(it, it.current_weight)}</b><br><span class="muted">zuletzt</span>` : "")).join("")}</ul></div>
    ${state.recent_sessions.length ? `<h2>Letzte Einheiten</h2><div class="card"><ul class="list">${state.recent_sessions.map((s) =>
      `<li><span class="grow"><span class="name">${esc(dateDe(s.date))} · ${esc(s.unit.replace("_home", " zuhause"))}</span><br><span class="meta">Woche ${s.week} · ${s.done} erledigt${s.skipped ? `, ${s.skipped} übersprungen` : ""}${s.status === "active" ? " · läuft" : ""}</span></span></li>`).join("")}</ul></div>` : ""}
    ${installLine()}${accountLine()}`;
}

// ---------- Training ----------
function firstOpen(s) {
  const i = s.items.findIndex((it) => !it.log);
  return i === -1 ? s.items.length : i;
}
function viewSession(s) {
  if (ui.index === null || ui.index > s.items.length) ui.index = firstOpen(s);
  const n = s.items.length, doneCount = s.items.filter((it) => it.log).length;
  const steps = `<div class="steps" role="tablist" aria-label="Übungen">${s.items.map((it, i) =>
    `<button data-go="${i}" class="${it.log ? it.log.status : ""} ${i === ui.index ? "cur" : ""}" aria-label="${esc(it.label)} ${esc(it.name)}"><i></i></button>`).join("")}</div>`;
  const top = `<div class="row"><p class="eyebrow grow">${esc(s.unit_name)} · Woche ${s.week}</p><span class="muted small">${doneCount} / ${n}</span></div>`;

  if (ui.index >= n) {
    const skipped = s.items.filter((it) => it.log?.status === "skipped").length, open = n - doneCount;
    return `${top}${steps}<h1>${open ? "Fast fertig" : "Geschafft"}</h1>
      <p class="muted">${doneCount - skipped} erledigt${skipped ? `, ${skipped} übersprungen` : ""}${open ? `, ${open} offen` : ""}.</p>
      <div class="card"><ul class="list">${s.items.map((it) => itemRow(it, it.log ? (it.log.status === "skipped" ? '<span class="muted">übersprungen</span>' : `<b>${weightText(it, it.log.weight_kg) ?? "✓"}</b>`) : '<span class="muted">offen</span>')).join("")}</ul></div>
      ${checklist("Cool-down (ca. 5 min)", "cooldown")}
      <p class="small muted">Danach 25–30 min locker rudern, Gesprächstempo.</p>
      <div class="actions"><button class="btn primary" data-finish>Training abschließen</button>
      ${open ? `<button class="btn" data-go="${firstOpen(s)}">Zur offenen Übung</button>` : ""}</div>`;
  }

  const it = s.items[ui.index], log = it.log;
  const usual = it.current_weight ?? it.target_min;
  const preset = log?.status === "done" ? log.weight_kg : usual; // a set saved without weight stays without
  const showWeight = (preset ?? usual ?? null) !== null;
  const perHand = it.per_hand ? " (pro Hantel)" : "";
  const setsNote = it.sets_today !== it.sets ? `<small>Entlastung, sonst ${it.sets} Sätze</small>` : "";
  return `${top}${steps}
    ${ui.index === 0 && !log ? checklist("Aufwärmen (ca. 15 min)", "warmup") : ""}
    <article class="card">
      <div class="ex-head">${picto(it, "ex-img")}<div class="grow"><p class="muted small" style="margin:0">Übung ${esc(it.label)}</p><h1>${esc(it.name)}</h1></div></div>
      <p class="cue">${esc(it.cue)}</p>
      ${points(it) ? `<button type="button" class="btn slim" ${opens(it)}>Worauf achten</button>` : ""}
      <dl class="facts">
        <div class="fact wide"><dt>Sätze × Wiederholungen</dt><dd>${dose(it, it.sets_today)}${setsNote}</dd></div>
        <div class="fact"><dt>Ziel</dt><dd>${esc(it.target ?? "–")}${it.note ? `<small>${esc(it.note)}</small>` : ""}</dd></div>
        <div class="fact"><dt>Aktuell</dt><dd>${weightText(it, it.current_weight) ?? "–"}${it.current_weight_date ? `<small>${esc(dateDe(it.current_weight_date))}</small>` : `<small>noch kein Eintrag</small>`}</dd></div>
        <div class="fact"><dt>Reserve (RIR)</dt><dd>${esc(it.rir ?? "–")}</dd></div>
        <div class="fact"><dt>Pause</dt><dd>${esc(it.rest ?? "–")}</dd></div>
      </dl>
      ${log ? `<p class="state ${log.status}">${log.status === "done" ? "✓ Erledigt" : "Übersprungen"}</p>` : ""}
      <form data-log="${it.id}">
        ${showWeight ? `<label class="wlabel" for="w">Gewicht heute${perHand}</label>
        <div class="weight"><button type="button" data-step="${-it.step_kg}" aria-label="${kg(it.step_kg)} kg weniger">−</button>
          <div class="field"><input id="w" name="weight" inputmode="decimal" autocomplete="off" value="${kg(preset)}"><span class="unit">kg</span></div>
          <button type="button" data-step="${it.step_kg}" aria-label="${kg(it.step_kg)} kg mehr">+</button></div>`
        : `<details><summary>Zusatzgewicht eintragen${perHand}</summary><div class="weight"><div class="field"><input id="w" name="weight" inputmode="decimal" autocomplete="off" aria-label="Zusatzgewicht in kg${perHand}" value=""><span class="unit">kg</span></div></div></details>`}
        <div class="extra">
          <label>Wiederholungen (optional)<input name="reps" autocomplete="off" placeholder="${esc(it.reps)}" value="${esc(log?.reps ?? "")}"></label>
          <label>RIR (optional)<input name="rir" inputmode="numeric" autocomplete="off" placeholder="${esc(it.rir ?? "")}" value="${esc(log?.rir ?? "")}"></label>
        </div>
        <div class="actions">
          <button class="btn primary" type="submit">${log?.status === "done" ? "Speichern" : "Erledigt"}</button>
          <div class="actions two">
            <button class="btn" type="button" data-skip="${it.id}">Überspringen</button>
            ${videos[key(it)] ? `<button class="btn" type="button" ${opens(it, true)}>▶ Video</button>` : `<button class="btn" type="button" disabled>Kein Video</button>`}
          </div>
        </div>
      </form>
    </article>
    <div class="row" style="justify-content:space-between">
      <button class="link" data-go="${n}">Zum Abschluss</button>
      <button class="link" data-abort>Training abbrechen</button>
    </div>`;
}

// ---------- Plan ----------
function viewPlan() {
  const p = ui.planPhase;
  const units = ["A", "B", "C", "C_home"];
  const names = { A: "Einheit A · Dienstag", B: "Einheit B · Donnerstag", C: "Einheit C · Sonntag", C_home: "Einheit C zuhause · Sonntag" };
  return `<p class="eyebrow">12-Wochen-Plan</p><h1>Plan</h1>
    <div class="seg" role="tablist">${[1, 2, 3].map((n) => `<button data-phase="${n}" class="${n === p ? "on" : ""}" aria-pressed="${n === p}">Phase ${n}</button>`).join("")}</div>
    <p class="muted small">Wochen ${p * 4 - 3}–${p * 4}${p === state.phase ? ` · aktuell Woche ${state.week}` : ""}</p>
    ${units.map((u) => `<h2>${names[u]}</h2><div class="card"><ul class="list">${plan.items.filter((it) => it.phase === p && it.unit === u).map((it) =>
      itemRow(it, `${it.current_weight !== null ? `<b>${weightText(it, it.current_weight)}</b>` : '<span class="muted">–</span>'}${videos[key(it)] ? `<br><button type="button" class="textlink" ${opens(it, true)} aria-label="${esc(it.name)}: Video">Video</button>` : ""}`)).join("")}</ul></div>`).join("")}
    ${checklist("Aufwärmen", "warmup")}${checklist("Cool-down", "cooldown")}
    <p class="small muted">Steigern, wenn alle Sätze am oberen Ende sauber gelingen: Beine +2,5–5 kg, Oberkörper +1–2,5 kg. Zweimal Ziel verfehlt → −10 %. Maßgeblich ist die Reserve (RIR), nicht die Zahl.</p>`;
}

// ---------- Übungen ----------
function exerciseEntry(it) {
  const [seconds, summary] = videos[key(it)] ?? [], trains = muscles[key(it)]?.[1];
  return `<li>${picto(it, "thumb")}<div class="grow"><span class="name">${esc(it.name)}</span>${trains ? `<br><span class="meta">${esc(trains)}</span>` : ""}
    ${summary ? `<p class="small">${esc(summary)}</p>` : ""}
    ${points(it) ? `<div class="pair"><button type="button" class="btn small" ${opens(it)} aria-label="${esc(it.name)}: Erklärung">Erklärung</button>${seconds
      ? `<button type="button" class="btn small" ${opens(it, true)} aria-label="${esc(it.name)}: Video, ${seconds} Sekunden">▶ Video · ${seconds} s</button>` : ""}</div>` : ""}</div></li>`;
}
/** All exercises by muscle group; one without a known pictogram (added through MCP) comes last. */
function viewExercises() {
  const byGroup = Object.entries({ ...groups, other: "Weitere Übungen" })
    .map(([id, title]) => ({ id, title, list: exercises.filter((it) => (muscles[key(it)]?.[0] ?? "other") === id) })).filter((g) => g.list.length);
  const chosen = byGroup.some((g) => g.id === ui.group) ? ui.group : null;
  const chip = (id, title) => `<button class="chip ${id === chosen ? "on" : ""}" data-group="${id ?? ""}" aria-pressed="${id === chosen}">${esc(title)}</button>`;
  return `<p class="eyebrow">Nachschlagen</p><h1>Übungen</h1>
    <p class="muted small">${exercises.length} Übungen nach Muskelgruppe, mit Erklärung und Kurzvideo.</p>
    <div class="chips scroll" role="group" aria-label="Muskelgruppe">${chip(null, "Alle")}${byGroup.map((g) => chip(g.id, g.title)).join("")}</div>
    ${byGroup.filter((g) => !chosen || g.id === chosen).map((g) => `<h2>${esc(g.title)} · ${g.list.length}</h2><div class="card"><ul class="list exercises">${g.list.map(exerciseEntry).join("")}</ul></div>`).join("")}`;
}

// ---------- Worauf achten ----------
const $technique = document.getElementById("technique");
const adviceList = (a) => (a ? `<dl class="advice"><div><dt>Häufiger Fehler</dt><dd><b>${esc(a[0])}</b> ${esc(a[1])}</dd></div>
    <div><dt>Leichter</dt><dd>${esc(a[2])}</dd></div>${a[3] ? `<div class="stop"><dt>Stopp-Zeichen</dt><dd>${esc(a[3])}</dd></div>` : ""}</dl>` : "");
/** A dialog outside #app: the weight form underneath keeps what has been typed. */
function openTechnique(name, title, play) {
  const [seconds, summary] = videos[name] ?? [], trains = muscles[name]?.[1];
  $technique.innerHTML = `<div class="row"><div class="grow"><p class="eyebrow">Worauf achten</p><h1 id="technique-title">${esc(title)}</h1></div>
      <button type="button" class="close" data-close aria-label="Schließen">✕</button></div>
    ${summary ? `<p class="small">${esc(summary)}</p>` : ""}${trains ? `<p class="muted small">Trainiert: ${esc(trains)}</p>` : ""}
    <img class="tech-img" src="/img/${esc(name)}-fokus.svg" alt="" width="240" height="240">
    ${seconds ? `<button type="button" class="btn slim" data-clip="${esc(name)}">▶ Kurzvideo ansehen (${seconds} s)</button>` : ""}
    <ol class="points">${focus[name].map(([what, how]) => `<li><b>${esc(what)}</b><span>${esc(how)}</span></li>`).join("")}</ol>
    ${adviceList(advice[name])}`;
  $technique.showModal();
  const clip = play && $technique.querySelector("[data-clip]");
  if (clip) toggleClip(clip);
  $technique.scrollTop = 0;
}
/** Technique video in place of the picture; loaded only when asked for. The button switches back. */
function toggleClip(button) {
  const shown = $technique.querySelector("video.tech-img"), still = $technique.querySelector("img.tech-img");
  button.dataset.label ??= button.textContent;
  still.hidden = !shown;
  button.textContent = shown ? button.dataset.label : "Bild ansehen";
  if (shown) return shown.remove();
  const video = Object.assign(document.createElement("video"), { className: "tech-img", src: `/video/${button.dataset.clip}.mp4`, controls: true, muted: true, playsInline: true, width: 720, height: 1280 });
  video.addEventListener("error", () => { // offline, or the login has expired
    if (!video.isConnected) return;
    toggleClip(button);
    button.textContent = "Video nicht geladen – nochmal versuchen";
  });
  still.after(video);
  video.play().catch(() => {}); // not allowed to start by itself: the controls are there
  $technique.scrollTop = 0;
}
$technique.addEventListener("click", (e) => {
  const clip = e.target.closest("[data-clip]");
  if (clip) toggleClip(clip);
  else if (e.target === $technique || e.target.closest("[data-close]")) $technique.close();
});
$technique.addEventListener("close", () => $technique.querySelector("video")?.remove());

// ---------- render & events ----------
let shown = null;
function render(quiet) {
  const s = state.active_session;
  const body = ui.tab === "plan" ? viewPlan() : ui.tab === "exercises" ? viewExercises() : s ? viewSession(s) : viewToday();
  const html = errorHtml() + body;
  if (quiet && html === shown) return; // keeps opened lists open
  $app.innerHTML = shown = html;
  document.querySelectorAll(".tabs button").forEach((b) => {
    b.classList.toggle("on", b.dataset.tab === ui.tab);
    if (b.dataset.tab === "today") b.textContent = s ? "Training" : "Heute";
  });
}
/** One line above the tabs while something has not reached the server. */
function renderNet() {
  const n = waiting(), kept = n ? `${n === 1 ? "1 Eintrag ist" : `${n} Einträge sind`} auf dem Handy gespeichert.` : "";
  $net.hidden = !problem || !state;
  $net.innerHTML = problem === "login" ? `Anmeldung abgelaufen. ${kept} <a href="/?login">Neu anmelden</a>` : `Offline. ${kept || "Trainieren geht trotzdem."}`;
}
/** Empty = no weight; anything but one plain number is an error, never a guess. */
function parseKg(v) {
  const s = String(v).trim();
  if (!s) return null;
  const m = /^(\d+(?:[.,]\d+)?)\s*(?:kg)?$/i.exec(s);
  if (!m) throw new Error("Gewicht bitte als einzelne Zahl eingeben, z. B. 57,5.");
  const n = Number(m[1].replace(",", "."));
  if (n > 1000) throw new Error("Gewicht bitte in kg eingeben, höchstens 1000.");
  return n;
}
const goto = (i) => { ui.index = i; scrollTo(0, 0); };

function logCurrent(itemId, status, form) {
  const entry = { plan_item_id: itemId, status };
  if (status === "done") {
    try { Object.assign(entry, { weight_kg: parseKg(form.weight?.value ?? ""), reps: form.reps.value.trim(), rir: form.rir.value.trim() }); }
    catch (e) { ui.error = e.message; return showError(); }
  }
  const session = state.active_session, index = ui.index;
  change({ type: "log", session: session.id, name: session.items.find((it) => it.id === itemId)?.name, entry });
  const s = state.active_session; // null if the session was ended elsewhere meanwhile
  if (s) {
    const next = s.items.findIndex((it, i) => i > index && !it.log);
    goto(next === -1 ? firstOpen(s) : next);
  }
  render();
}

document.querySelector(".tabs").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-tab]");
  if (b) { ui.tab = b.dataset.tab; ui.error = null; render(); scrollTo(0, 0); }
});
$app.addEventListener("submit", (e) => {
  const form = e.target.closest("form[data-log]");
  if (!form) return;
  e.preventDefault();
  if (!doubleTap()) logCurrent(Number(form.dataset.log), "done", form);
});
$app.addEventListener("click", (e) => {
  const t = e.target.closest("button");
  if (!t) return;
  const d = t.dataset;
  if (d.technique) openTechnique(d.technique, d.title, "play" in d);
  else if (d.unit) { ui.unit = d.unit; render(); }
  else if (d.group !== undefined) { ui.group = d.group || null; render(); $app.querySelector(".chips .on").scrollIntoView({ inline: "center", block: "nearest" }); }
  else if (d.phase) { ui.planPhase = Number(d.phase); render(); }
  else if (d.go !== undefined) { goto(Number(d.go)); render(); }
  else if (d.step) {
    const input = t.closest(".weight").querySelector("input");
    try { input.value = kg(Math.max(0, (parseKg(input.value) ?? 0) + Number(d.step))); }
    catch (err) { ui.error = err.message; showError(); }
  }
  else if (d.week) { change({ type: "week", week: Number(d.week) }); render(); }
  else if ("install" in d) { ui.install.prompt(); ui.install = null; render(); }
  else if (doubleTap()) return;
  else if ("start" in d) { change({ type: "start", unit: ui.unit, week: state.week }); scrollTo(0, 0); render(); }
  else if (d.skip) logCurrent(Number(d.skip), "skipped");
  else if ("finish" in d) { change({ type: "finish", session: state.active_session.id }); ui.unit = state.suggested_unit; scrollTo(0, 0); render(); }
  else if ("abort" in d) {
    if (confirm("Training abbrechen? Die Einträge dieser Einheit werden gelöscht.")) { change({ type: "delete", session: state.active_session.id }); render(); }
  }
});
$app.addEventListener("click", (e) => {
  if (!e.target.closest("[data-logout]")) return;
  const n = waiting();
  if (!navigator.onLine) { e.preventDefault(); ui.error = "Abmelden geht nur mit Verbindung."; showError(); }
  else if (n && !confirm(`${n === 1 ? "Ein Eintrag ist" : `${n} Einträge sind`} noch nicht übertragen und ${n === 1 ? "geht" : "gehen"} beim Abmelden verloren. Trotzdem abmelden?`)) e.preventDefault();
  else forget();
});

// ---------- app: resuming, installing, updating ----------
// The installed app is resumed from memory, possibly days later: catch up when it becomes visible.
let outdated = false;
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") return;
  if (outdated && !typing() && !$technique.open) return location.reload();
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
