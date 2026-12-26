// One frame of the moving figure: a pose from scenes.js with the markers of the technique point from focus.js.
// Pure functions that return SVG as text, used by the app (player.js) and by the video files (scripts/build-videos.mjs).
import focus from "./focus.js";
import { smooth } from "./physics.js";
import { COVERED, FLOOR, floor, posed, ringPath } from "./rig.js";
import scenes from "./scenes.js";

export const clamp = (x) => Math.max(0, Math.min(1, x));
export const out = (x) => 1 - (1 - clamp(x)) ** 3;
/** Opacity of something visible from a to b. */
export const vis = (t, a, b, d = 0.3) => Math.min(out((t - a) / d), clamp((b - t) / d));
export const n = (v) => String(Math.round(v * 100) / 100);
export const group = (o, s) => (o > 0.002 ? `<g opacity="${n(o)}">${s}</g>` : "");

/** Value of a [seconds, value] track. A third entry "even" means at an even speed up to there: the pose itself knows how it speeds up and slows down. */
export function track(keys, t) {
  if (!keys) return 0;
  let i = keys.findIndex(([at]) => at > t);
  if (i === -1) return keys.at(-1)[1];
  if (i === 0) return keys[0][1];
  const [a, x] = keys[i - 1], [b, y, how] = keys[i], k = (t - a) / (b - a);
  return x + (y - x) * (how === "even" ? k : smooth(k));
}

/** Scenes with absolute times. The main view must go on where it last stopped; a scene with its own view has its own progress. */
export function timeline(name) {
  const s = scenes[name], list = [];
  let t = 0, d = s.intro.d?.[0][1] ?? 0;
  for (const part of [s.intro, ...s.cues, s.outro]) {
    if (!part.view && part.d && part.d[0][1] !== d) throw new Error(`${name}: scene at ${t} s starts at d = ${part.d[0][1]}, the last one ended at ${d}`);
    if (part.d && !part.view) d = part.d.at(-1)[1];
    list.push({ ...part, cue: s.cues.includes(part) ? s.cues.indexOf(part) : null, d: part.d ?? [[0, d]], start: t, end: t + part.dur, view: part.view ?? s.view });
    t += part.dur;
  }
  if (s.cues.length !== focus[name].length) throw new Error(`${name}: ${s.cues.length} scenes for ${focus[name].length} technique points`);
  return { ...s, name, list, end: t };
}

// ---------- markers ----------
/** Strokes with an edge in the colour of the ground, so they stay visible on the body. */
const strokes = (d, colour, width = 5) => `<g class="cue ${colour}"><path class="under" d="${d}" stroke-width="${width + 4}"/><path d="${d}" stroke-width="${width}"/></g>`;
function arrowPath([x, y], angle, length) {
  const c = Math.cos((angle * Math.PI) / 180), s = -Math.sin((angle * Math.PI) / 180), p = (a, b) => `${n(x + a * c - b * s)} ${n(y + a * s + b * c)}`;
  return `M${p(0, 0)}L${p(length, 0)}M${p(length - 7, -7)}L${p(length, 0)}L${p(length - 7, 7)}`;
}
/** behind: only what lies behind the figure, the circles; otherwise only what lies on top of it. */
function marker(m, j, colour, t, beside, behind) {
  if (behind && (m.line || m.arrow || m.arc)) return "";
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
  if (behind) return strokes(ringPath(at, m.r), colour, 4.5);
  return (m.push === undefined ? "" : strokes(arrowPath([at[0] + (r + 13) * Math.cos((m.push * Math.PI) / 180), at[1]], m.push, 20 + 4 * Math.sin(t * 5)), colour));
}

/** Figure, ground and markers of scene s of the timeline v, u seconds into it. clock: seconds that go on when a scene is repeated, for the steps of a walk. */
export function stage(v, s, u, clock) {
  const { scale = 1, dx = 0 } = v, p = { d: track(s.d, u), e: track(s.e, u), w: (v.walks ?? 0) * clock, err: s.err };
  const { art, joints } = posed(`${v.name} ${n(clock)} s`, () => s.view(p), s.hide);
  let marks = "", under = "";
  const m = focus[v.name][s.cue];
  if (m) {
    const show = (o, bad) => {
      if (o <= 0.002 || (m.inset && !s.mark)) return;
      const all = s.mark ? s.mark(joints, p, bad) : [m], draw = (behind) => all.map((x) => group(o * (x.o ?? 1), marker(x, joints, bad ? "bad" : "good", u, s.beside ?? 19, behind))).join("");
      under += draw(true); marks += draw(false);
    };
    if (s.wrong) show(vis(u, s.wrong[0], s.wrong[1]), true);
    show(s.stay ? 1 : vis(u, s.wrong ? s.wrong[1] + 0.2 : 0.2, s.dur), false);
  }
  const ground = s.noFloor ? "" : v.walks && s.view === v.view // the ground passes by under a walking figure
    ? Array.from({ length: 6 }, (_, i) => `<path class="line" d="M${n(((((i * 60 - clock * v.walks * (v.stride ?? 83) * scale) % 360) + 360) % 360) - 60)} ${FLOOR + 9}h14"/>`).join("") : "";
  return `${s.noFloor ? "" : floor(-120, 360)}${ground}<g transform="translate(${n(120 - 120 * scale + dx)} ${n(FLOOR - FLOOR * scale)}) scale(${scale})">${under}${art}${marks}</g>`;
}

// ---------- endless scenes for the app ----------
/**
 * What the app repeats: the whole movement (cue null) or one technique point. A scene that does not end as it began goes back
 * the way it came; where that would be no real movement (several stages, or back into the mistake), `cut` asks for a cross-fade.
 */
function endless(v, cue) {
  const from = cue === null ? { ...v.list[0], ...v.loop } : v.list[cue + 1], s = { ...from, stay: !from.wrong }; // stay: the marker does not blink when the scene starts again
  if (stage(v, { ...s, cue: null }, 0, 0) === stage(v, { ...s, cue: null }, s.dur, 0)) return s;
  const values = s.d.map(([, d]) => d), first = values[0], last = values.at(-1);
  if (Math.min(...values) < -1 || Math.max(...values) > 1 || (s.e && s.e[0][1] !== s.e.at(-1)[1])) return { ...s, cut: true };
  const hold = s.dur + 0.6, back = hold + 0.5 + 0.8 * Math.abs(last - first);
  return { ...s, d: [...s.d, [hold, last], [back, first]], dur: back + 0.3 };
}
/** Leaves out a far arm or leg only if the near one covers it during the whole scene. */
export function settled(v, s) {
  const hide = { arm: true, leg: true }, frames = Math.ceil(Math.max(s.dur, v.walks ? 4 : 0) * 20);
  for (let k = 0; k <= frames; k++) {
    const u = k / 20, { gaps } = posed(v.name, () => s.view({ d: track(s.d, Math.min(u, s.dur)), e: track(s.e, Math.min(u, s.dur)), w: (v.walks ?? 0) * u, err: s.err }));
    for (const limb of ["arm", "leg"]) if (!(gaps[limb] < COVERED)) hide[limb] = false;
  }
  return { ...s, hide };
}
/** All endless scenes of an exercise: { whole, cues } on top of its timeline. */
export function repeats(name) {
  const v = timeline(name);
  return { ...v, whole: settled(v, endless(v, null)), cues: focus[name].map((_, i) => settled(v, endless(v, i))) };
}
