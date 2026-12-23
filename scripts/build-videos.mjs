// Generates public/video/<name>.mp4, the technique videos, and public/videos.js, the list of them with length and summary.
// Motion is in video-scenes.mjs, the cues come from icon-focus.mjs, the figure from icon-rig.mjs.
// Needs ffmpeg, the font Inter and Playwright with Chromium (none is a dependency of the app).
//   npm run videos                        all
//   npm run videos -- dead-bug            only this one
//   npm run videos -- --sheet out.png …   contact sheet with two frames per second, to check the motion
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import focus from "./icon-focus.mjs";
import { FLOOR, STYLE, floor, inset, posed, warnings } from "./icon-rig.mjs";
import scenes from "./video-scenes.mjs";

const FPS = 30, W = 1080, H = 1920, OUT_W = 720; // laid out at W × H, rendered at OUT_W
const RED = "#dc2626", GREEN = "#15914a", BG = "#f3f1ec";
const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => (1 - Math.cos(Math.PI * clamp(x))) / 2;
const out = (x) => 1 - (1 - clamp(x)) ** 3;
/** Opacity of something visible from a to b. */
const vis = (t, a, b, d = 0.3) => Math.min(out((t - a) / d), clamp((b - t) / d));
const n = (v) => String(Math.round(v * 100) / 100);
const group = (o, s) => (o > 0.002 ? `<g opacity="${n(o)}">${s}</g>` : "");

/** Value of a [seconds, value] track. */
function track(keys, t) {
  if (!keys) return 0;
  let i = keys.findIndex(([at]) => at > t);
  if (i === -1) return keys.at(-1)[1];
  if (i === 0) return keys[0][1];
  const [a, x] = keys[i - 1], [b, y] = keys[i];
  return x + (y - x) * ease((t - a) / (b - a));
}

/** Scenes with absolute times. The main view must go on where it last stopped; a scene with its own view has its own progress. */
function timeline(name) {
  const s = scenes[name], list = [];
  let t = 0, d = s.intro.d?.[0][1] ?? 0;
  for (const part of [s.intro, ...s.cues, s.outro]) {
    if (!part.view && part.d && part.d[0][1] !== d) throw new Error(`${name}: scene at ${t} s starts at d = ${part.d[0][1]}, the last one ended at ${d}`);
    if (part.d && !part.view) d = part.d.at(-1)[1];
    list.push({ ...part, d: part.d ?? [[0, d]], start: t, end: t + part.dur, view: part.view ?? s.view });
    t += part.dur;
  }
  if (s.cues.length !== focus[name].length) throw new Error(`${name}: ${s.cues.length} scenes for ${focus[name].length} technique points`);
  return { ...s, list, end: t };
}

// ---------- markers ----------
/** Strokes with a light edge, so they stay visible on the dark body. */
const strokes = (d, colour, width = 5) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="${BG}" stroke-width="${width + 4}"/><path d="${d}" stroke="${colour}" stroke-width="${width}"/></g>`;
function arrowPath([x, y], angle, length) {
  const c = Math.cos((angle * Math.PI) / 180), s = -Math.sin((angle * Math.PI) / 180), p = (a, b) => `${n(x + a * c - b * s)} ${n(y + a * s + b * c)}`;
  return `M${p(0, 0)}L${p(length, 0)}M${p(length - 7, -7)}L${p(length, 0)}L${p(length - 7, 7)}`;
}
function marker(m, j, colour, t, beside) {
  if (m.line) {
    let pts = m.line.map((k) => (Array.isArray(k) ? k : j[k]));
    if (["neck", "head"].includes(m.line[0])) pts.reverse();
    const a = pts[0], b = pts.at(-1), len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
    if (m.extend) pts = [[a[0] - ux * m.extend, a[1] - uy * m.extend], [b[0] + ux * m.extend, b[1] + uy * m.extend]];
    pts = pts.map(([x, y]) => [x + uy * beside, y - ux * beside]); // to the side of the back
    const p = pts.map(([x, y]) => `${n(x)} ${n(y)}`);
    if (pts.length > 2 || m.extend || j["far shoulder"] || !m.line.includes("hip")) return strokes(`M${p.join("L")}`, colour);
    // side view: along the spine, which may be round
    const bow = [2 * j.back[0] - (j.hip[0] + j.shoulder[0]) / 2, 2 * j.back[1] - (j.hip[1] + j.shoulder[1]) / 2];
    return strokes(`M${p[0]}Q${n(bow[0] + uy * beside)} ${n(bow[1] - ux * beside)} ${p[1]}`, colour);
  }
  if (m.arrow) return strokes(arrowPath(m.arrow, m.angle, 18 + 4 * Math.sin(t * 5)), colour);
  if (m.arc) { // angle between the body (straight down) and a limb
    const [x, y] = m.arc, r = 27, a = Math.atan2(m.to[1] - y, m.to[0] - x), body = Math.PI / 2;
    return strokes(`M${n(x + r * Math.cos(body))} ${n(y + r)}A${r} ${r} 0 0 ${m.side > 0 ? 0 : 1} ${n(x + r * Math.cos(a))} ${n(y + r * Math.sin(a))}`, colour, 4.5);
  }
  const at = Array.isArray(m.on) ? m.on : j[m.on], r = m.r ?? 13;
  const ring = `M${n(at[0] - r)} ${n(at[1])}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  return strokes(ring, colour, 4.5) + (m.push === undefined ? "" : strokes(arrowPath([at[0] + (r + 7) * Math.cos((m.push * Math.PI) / 180), at[1]], m.push, 20 + 4 * Math.sin(t * 5)), colour));
}

// ---------- one frame ----------
function stage(v, s, t) {
  const u = t - s.start, { scale = 1, dx = 0 } = v, p = { d: track(s.d, u), e: track(s.e, u), w: (v.walks ?? 0) * t, err: s.err };
  const { art, joints } = posed(`${v.name} ${n(t)} s`, () => s.view(p));
  let marks = "", cue = v.list.indexOf(s) - 1;
  const m = focus[v.name][cue];
  if (m) {
    const show = (o, bad) => o > 0.002 && !(m.inset && !s.mark) && (marks += (s.mark ? s.mark(joints, p, bad) : [m]).map((x) => group(o * (x.o ?? 1), marker(x, joints, bad ? RED : GREEN, u, s.beside ?? 19))).join(""));
    if (s.wrong) show(vis(u, s.wrong[0], s.wrong[1]), true);
    show(vis(u, s.wrong ? s.wrong[1] + 0.2 : 0.2, s.dur), false);
  }
  const ground = s.noFloor ? "" : v.walks && s.view === v.view // the ground passes by under a walking figure
    ? Array.from({ length: 6 }, (_, i) => `<path class="line" d="M${n(((((i * 60 - t * v.walks * 83 * scale) % 360) + 360) % 360) - 60)} ${FLOOR + 9}h14"/>`).join("") : "";
  return `${s.noFloor ? "" : floor(-20, 260)}${ground}<g transform="translate(${n(120 - 120 * scale + dx)} ${n(FLOOR - FLOOR * scale)}) scale(${scale})">${art}${marks}</g>`;
}
const caption = (o, number, head, text, bad) => (o <= 0.002 ? "" :
  `<div class="cap${bad ? " bad" : ""}" style="opacity:${n(o)};transform:translateY(${n((1 - o) * 14)}px)"><span class="num">${number}</span><div><h2>${head}</h2><p>${text}</p></div></div>`);

function frame(v, t) {
  const i = Math.max(0, v.list.findLastIndex((s) => t >= s.start)), s = v.list[i], before = v.list[i - 1];
  const change = before && before.view !== s.view ? out((t - s.start) / 0.3) : 1; // cross-fade between views
  let art = group(change, stage(v, s, t)) + (change < 1 ? group(1 - change, stage(v, { ...before, wrong: undefined, cue: null }, before.end - 0.001)) : "");
  let caps = "", small = "";
  const [intro, ...rest] = v.list, outro = rest.pop();
  const lead = clamp((intro.end - t) / 0.3);
  if (lead > 0) caps += `<div class="lead" style="opacity:${n(lead)}">${v.lead}</div>`;
  rest.forEach((c, k) => {
    const m = focus[v.name][k], u = t - c.start;
    if (u < 0 || t >= c.end) return;
    if (c.wrong) caps += caption(vis(u, c.wrong[0], c.wrong[1]), "✕", "Nicht so", c.wrong[2], true);
    const o = vis(u, c.wrong ? c.wrong[1] : 0.1, c.dur);
    caps += caption(o, k + 1, m.say[0], c.say ?? m.say[1]);
    if (m.inset && !c.mark) small = `<svg class="inset" viewBox="6 6 92 84" style="opacity:${n(o)}">${inset({ ...m.inset, corner: "l" })}</svg>`;
  });
  const label = (x) => (x?.label ? 1 : 0), labelO = label(s) * change + label(before) * (1 - change);
  const r = t - outro.start;
  if (r > 0) caps += `<ul${rest.length > 5 ? ' class="most"' : rest.length > 4 ? ' class="many"' : ""}>${focus[v.name].map((m, k) => `<li style="opacity:${n(out((r - 0.3 - k * 0.4) / 0.4))}"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="#15803d"/><path d="M11 21l6 6l12 -13" pathLength="1" stroke-dasharray="${n(out((r - 0.45 - k * 0.4) / 0.35))} 1" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>${m.say[0]}</li>`).join("")}</ul>`;
  return `<header><small>Technik</small><h1${v.title.length > 15 ? ' class="long"' : ""}>${v.title}</h1></header>
<div class="steps" style="opacity:${n(out((t - intro.end + 0.3) / 0.3))}">${rest.map((c) => `<i><b style="width:${n(clamp((t - c.start) / c.dur) * 100)}%"></b></i>`).join("")}</div>
<svg class="stage" viewBox="0 0 240 240">${art}</svg>${small}<div class="view" style="opacity:${n(labelO)}">${s.label ?? before?.label ?? ""}</div><footer>${caps}</footer>`;
}

const CSS = `*{box-sizing:border-box;margin:0;padding:0}body{width:${W}px;height:${H}px;background:${BG};color:#16181d;font-family:"Inter Display",Inter,system-ui,sans-serif;overflow:hidden;position:relative}
header{position:absolute;left:84px;right:84px;top:150px}small{display:block;color:#c2410c;font-size:40px;font-weight:700}h1{font-size:112px;line-height:1.1;font-weight:800;letter-spacing:-.025em;white-space:nowrap}h1.long{font-size:74px;line-height:1.6}
.steps{position:absolute;left:84px;right:84px;top:358px;display:flex;gap:14px}.steps i{flex:1;height:12px;border-radius:9px;background:#dcd9d1;overflow:hidden}.steps b{display:block;height:100%;background:#15803d}
.stage{position:absolute;left:0;top:425px;width:1080px;height:1080px;overflow:visible}svg.inset{position:absolute;left:84px;top:500px;width:320px}.view{position:absolute;left:84px;top:420px;font-size:38px;font-weight:600;color:#5c616b}
footer{position:absolute;left:84px;right:84px;top:1462px;height:370px}footer>*{position:absolute;left:0;right:0;top:0}
.lead{font-size:54px;line-height:1.28;font-weight:600;text-wrap:balance}.cap{display:flex;gap:34px}.num{flex:none;width:92px;height:92px;border-radius:50%;background:#15803d;color:#fff;font-size:52px;font-weight:700;display:grid;place-items:center}
h2{font-size:66px;line-height:1.12;font-weight:750;letter-spacing:-.015em;padding-top:9px;text-wrap:balance}.cap p{font-size:46px;line-height:1.3;color:#4d525c;margin-top:14px;text-wrap:pretty}.bad .num{background:#b91c1c}.bad h2{color:#b91c1c}
ul{list-style:none}li{display:flex;align-items:center;gap:30px;font-size:52px;line-height:1.2;font-weight:650;margin-bottom:22px}li svg{width:62px;flex:none}.many li{font-size:48px;margin-bottom:9px}.most li{font-size:42px;margin-bottom:8px}.most svg{width:50px}
.inset rect.inset{fill:#fff;stroke:#d9d6ce;stroke-width:2}text.scale{fill:#15803d}.span{fill:none;stroke:${GREEN};stroke-width:2.5;stroke-linecap:round}.print{fill:#1d2128}.guide{fill:none;stroke:${GREEN};stroke-width:2;stroke-dasharray:4 4}${STYLE.split("@media")[0]}`;

// ---------- output ----------
const args = process.argv.slice(2), sheet = args[0] === "--sheet" ? args.splice(0, 2)[1] : null;
const names = args.length ? args : Object.keys(scenes);
for (const name of names) if (!scenes[name]) throw new Error(`no scenes for ${name}`);
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch();
const newPage = async (scale) => {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: scale });
  await page.setContent(`<!DOCTYPE html><style>${CSS}</style><body>`);
  return page;
};
/** Shows a frame; reports text that does not fit. */
const show = (page, html) => page.evaluate((h) => {
  document.body.innerHTML = h;
  return [...document.querySelectorAll("footer>*,h1")].filter((e) => e.getBoundingClientRect().bottom > 1860 || e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent);
}, html);
const tooLong = new Set();

if (sheet) {
  const page = await newPage(0.2), shots = [];
  for (const name of names) {
    const v = { ...timeline(name), name };
    for (let t = 0.25; t < v.end; t += 0.5) {
      (await show(page, frame(v, t))).forEach((x) => tooLong.add(`${name}: ${x}`));
      shots.push(`<img src="data:image/png;base64,${(await page.screenshot()).toString("base64")}">`);
    }
  }
  const all = await browser.newPage({ viewport: { width: 12 * 220, height: 100 } });
  await all.setContent(`<style>body{margin:0;display:flex;flex-wrap:wrap;gap:4px}</style>${shots.join("")}`);
  await all.screenshot({ path: sheet, fullPage: true });
} else {
  const dir = new URL("../public/video/", import.meta.url);
  mkdirSync(dir, { recursive: true });
  const pages = await Promise.all([1, 2, 3, 4].map(() => newPage(OUT_W / W)));
  for (const name of names) {
    const v = { ...timeline(name), name }, total = Math.round(v.end * FPS);
    const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "png", "-i", "-", "-c:v", "libx264", "-crf", "20", "-preset", "slow",
      "-vf", "scale=in_range=pc:out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
      "-movflags", "+faststart", new URL(`${name}.mp4`, dir).pathname], { stdio: ["pipe", "inherit", "inherit"] });
    const closed = new Promise((ok, fail) => ff.on("close", (code) => (code ? fail(new Error(`ffmpeg: ${code}`)) : ok())));
    for (let i = 0; i < total; i += pages.length) {
      const shots = await Promise.all(pages.slice(0, total - i).map(async (page, k) => {
        (await show(page, frame(v, (i + k) / FPS))).forEach((x) => tooLong.add(`${name}: ${x}`));
        return page.screenshot();
      }));
      for (const shot of shots) if (!ff.stdin.write(shot)) await new Promise((r) => ff.stdin.once("drain", r));
    }
    ff.stdin.end();
    await closed;
    console.log(`${name}.mp4  ${n(v.end)} s`);
  }
  const list = Object.keys(scenes).filter((name) => existsSync(new URL(`${name}.mp4`, dir))).map((name) => `  ${JSON.stringify(name)}: ${JSON.stringify([Math.round(timeline(name).end), scenes[name].lead])},`);
  writeFileSync(new URL("../public/videos.js", import.meta.url), `// Generated by scripts/build-videos.mjs — do not edit by hand.\n// Pictogram name -> [length in seconds of /video/<name>.mp4, the exercise in one sentence].\nexport default {\n${list.join("\n")}\n};\n`);
}
await browser.close();
// One line per kind of warning: the pose checks of the rig run on every frame.
const seen = new Map();
for (const w of [...warnings, ...[...tooLong].map((x) => `text does not fit: ${x}`)]) {
  const kind = w.replace(/-?[\d.]+/g, "#");
  if (!seen.has(kind)) seen.set(kind, w);
}
for (const w of seen.values()) console.warn("warning:", w);
if (seen.size) process.exitCode = 1;
