// Generates public/video/<name>.mp4: the technique of an exercise as one film with captions. The app draws the figure itself (public/player.js).
// Motion is in public/scenes.js, the cues come from public/focus.js, the frames from public/figure.js.
// Needs ffmpeg, the font Schibsted Grotesk (public/fonts) and Playwright with Chromium (none is a dependency of the app).
//   npm run videos                        all
//   npm run videos -- dead-bug            only this one
//   npm run videos -- --sheet out.png …   contact sheet with two frames per second, to check the motion
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { clamp, group, n, out, settled, stage, timeline, vis } from "../public/figure.js";
import focus from "../public/focus.js";
import { figureStyle, inset, onField, warnings } from "../public/rig.js";
import scenes from "../public/scenes.js";

const FPS = 30, W = 1080, H = 1920, OUT_W = 720; // laid out at W × H, rendered at OUT_W
const COLOURS = onField("none"), BG = COLOURS.ground;

// ---------- one frame ----------
const caption = (o, number, head, text, bad) => (o <= 0.002 ? "" :
  `<div class="cap${bad ? " bad" : ""}" style="opacity:${n(o)};transform:translateY(${n((1 - o) * 14)}px)"><span class="num">${number}</span><div><h2>${head}</h2><p>${text}</p></div></div>`);

function frame(v, t) {
  const i = Math.max(0, v.list.findLastIndex((s) => t >= s.start)), s = v.list[i], before = v.list[i - 1];
  const change = before && before.view !== s.view ? out((t - s.start) / 0.3) : 1; // cross-fade between views
  let art = group(change, stage(v, s, t - s.start, t)) + (change < 1 ? group(1 - change, stage(v, { ...before, wrong: undefined, cue: null }, before.dur - 0.001, before.end - 0.001)) : "");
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
  if (r > 0) caps += `<ul${rest.length > 5 ? ' class="most"' : rest.length > 4 ? ' class="many"' : ""}>${focus[v.name].map((m, k) => `<li style="opacity:${n(out((r - 0.3 - k * 0.4) / 0.4))}"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="#0e0e10"/><path d="M11 21l6 6l12 -13" pathLength="1" stroke-dasharray="${n(out((r - 0.45 - k * 0.4) / 0.35))} 1" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>${m.say[0]}</li>`).join("")}</ul>`;
  return `<header><small>Technik</small><h1${v.title.length > 15 ? ' class="long"' : ""}>${v.title}</h1></header>
<div class="steps" style="opacity:${n(out((t - intro.end + 0.3) / 0.3))}">${rest.map((c) => `<i><b style="width:${n(clamp((t - c.start) / c.dur) * 100)}%"></b></i>`).join("")}</div>
<svg class="stage" viewBox="0 0 240 240">${art}</svg>${small}<div class="view" style="opacity:${n(labelO)}">${s.label ?? before?.label ?? ""}</div><footer>${caps}</footer>`;
}

/** The timeline with the far limbs settled for each scene, so that none blinks. */
const film = (name) => { const v = timeline(name); return { ...v, list: v.list.map((s) => settled(v, s)) }; };
const CSS = `*{box-sizing:border-box;margin:0;padding:0}body{width:${W}px;height:${H}px;background:${BG};color:#0e0e10;font-family:"Schibsted Grotesk",system-ui,sans-serif;overflow:hidden;position:relative}
header{position:absolute;left:84px;right:84px;top:150px}small{display:block;color:#0e0e10;font-size:40px;font-weight:700}h1{font-size:112px;line-height:1.1;font-weight:800;letter-spacing:-.025em;white-space:nowrap}h1.long{font-size:74px;line-height:1.6}
.steps{position:absolute;left:84px;right:84px;top:358px;display:flex;gap:14px}.steps i{flex:1;height:12px;border-radius:9px;background:#aeb3bc;overflow:hidden}.steps b{display:block;height:100%;background:#0e0e10}
.stage{position:absolute;left:0;top:425px;width:1080px;height:1080px;overflow:visible}svg.inset{position:absolute;left:84px;top:500px;width:320px}.view{position:absolute;left:84px;top:420px;font-size:38px;font-weight:600;color:#3a3d44}
footer{position:absolute;left:84px;right:84px;top:1462px;height:370px}footer>*{position:absolute;left:0;right:0;top:0}
.lead{font-size:54px;line-height:1.28;font-weight:600;text-wrap:balance}.cap{display:flex;gap:34px}.num{flex:none;width:92px;height:92px;border-radius:50%;background:#0e0e10;color:#fff;font-size:52px;font-weight:700;display:grid;place-items:center}
h2{font-size:66px;line-height:1.12;font-weight:750;letter-spacing:-.015em;padding-top:9px;text-wrap:balance}.cap p{font-size:46px;line-height:1.3;color:#2b2d33;margin-top:14px;text-wrap:pretty}.bad .num{background:#c8102e}.bad h2{color:#c8102e}
ul{list-style:none}li{display:flex;align-items:center;gap:30px;font-size:52px;line-height:1.2;font-weight:650;margin-bottom:22px}li svg{width:62px;flex:none}.many li{font-size:48px;margin-bottom:9px}.most li{font-size:42px;margin-bottom:8px}.most svg{width:50px}
${figureStyle(COLOURS)}`;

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
    const v = film(name);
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
    const v = film(name), total = Math.round(v.end * FPS);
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
