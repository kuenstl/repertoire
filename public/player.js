// Plays the figure of figure.js in the technique view: the whole movement or one technique point, over and over, drawn on the phone.
import { group, out, repeats, stage, vis } from "./figure.js";
import focus from "./focus.js";
import { figureStyle, inset, warnings } from "./rig.js";

const FADE = 0.3;
/**
 * host: an empty element; the figure lives in its shadow root, so that its styles stay there. colours: see onField in rig.js.
 * onChange({ label, bad, text }) is told what is on screen: the view if it is not the usual one, and the mistake or the point.
 */
export function createPlayer(host, name, colours, onChange) {
  const v = repeats(name), root = host.attachShadow({ mode: "open" });
  root.innerHTML = `<style>${figureStyle(colours)}:host{display:block;position:relative}.stage{display:block;width:100%;height:100%;overflow:visible}.above{position:absolute;left:.6rem;top:.6rem;width:6.6rem}.above.r{left:auto;right:.6rem}.above[hidden]{display:none}</style>`
    + `<svg class="stage" viewBox="0 0 240 218"></svg><svg class="above" viewBox="6 6 92 84" hidden></svg>`;
  const svg = root.querySelector(".stage"), above = root.querySelector(".above");
  let cue = null, s = v.whole, u = 0, clock = 0, before = 0, frame = 0, art = "", from = "", blend = 1, told = "";

  function draw() {
    const now = stage(v, s, u, clock), next = blend < 1 ? group(1 - out(blend), from) + group(out(blend), now) : now;
    warnings.length = 0; // meant for the scripts and the tests
    if (next !== art) svg.innerHTML = art = next;
    const m = focus[name][cue], bad = !!s.wrong && u < s.wrong[1];
    const says = { label: s.label ?? "", bad, text: m ? (bad ? s.wrong[2] : m.say[0]) : "" };
    if (told !== (told = JSON.stringify(says))) onChange(says);
  }
  function cut() { from = art; blend = 0; }
  function tick(time) {
    const dt = Math.min(0.1, (time - before) / 1000);
    before = time; clock += dt; u += dt; blend = Math.min(1, blend + dt / FADE);
    if (u >= s.dur) { if (s.cut) cut(); u %= s.dur; }
    draw();
    frame = requestAnimationFrame(tick);
  }
  const player = {
    get cue() { return cue; },
    get playing() { return frame !== 0; },
    /** Shows technique point i, or the whole movement (null), from its beginning. Standing still it shows the correct form. */
    show(i, play) {
      player.pause();
      cue = i; s = i === null ? v.whole : v.cues[i]; u = 0;
      const m = focus[name][i];
      above.toggleAttribute("hidden", !(m?.inset && !s.mark));
      if (m?.inset) above.innerHTML = inset({ ...m.inset, corner: "l" });
      if (play) { if (art) cut(); player.play(); }
      else { u = s.wrong ? (s.wrong[1] + s.dur) / 2 : s.dur / 2; blend = 1; draw(); }
    },
    play() { if (!frame) { before = performance.now(); draw(); frame = requestAnimationFrame(tick); } },
    pause() { cancelAnimationFrame(frame); frame = 0; },
  };
  return player;
}
