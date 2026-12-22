// The technique videos: how each exercise moves, and what is shown while each cue from icon-focus.mjs is on screen.
// Pose coordinates as in build-icons.mjs. d = progress of the movement (0 start, 1 end), e = size of the typical mistake,
// w = walking phase. Keys are [seconds, value] pairs within the scene; values ease between them.
import { at, bench, box, dumbbell, front, joint, kettlebell, side } from "./icon-rig.mjs";

const mix = (a, b, k) => a + (b - a) * k;
const mixP = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
const plus = ([x, y], dx, dy) => [x + dx, y + dy];
const angleOf = (a, b) => (Math.atan2(a[1] - b[1], b[0] - a[0]) * 180) / Math.PI;

/** One repetition starting at s: there, hold, back. */
const rep = (s, there, hold, back) => [[s, 0], [s + there, 1], [s + there + hold, 1], [s + there + hold + back, 0]];
const reps = (...list) => [[0, 0], ...list.flat()];
/** The mistake grows, stays, and is corrected. */
const mistake = (s, grow, stay, fix) => [[0, 0], [s, 0], [s + grow, 1], [s + grow + stay, 1], [s + grow + stay + fix, 0]];

// ---------- poses ----------
const gobletSide = ({ d }) => {
  const ankle = [118, 198], knee = at(ankle, mix(86, 69, d), 44), hip = at(knee, mix(97, 181, d), 46), torso = mix(87, 69, d);
  const shoulder = at(hip, torso, 60), grip = plus(shoulder, 27, 5);
  return side({ hip, torso, head: mix(88, 76, d), farLeg: { ankle: [126, 198], knee: plus(knee, 8, 0) }, nearLeg: { ankle, knee },
    farArm: { hand: plus(grip, 1, 5) }, nearArm: { hand: plus(grip, -4, 7) }, between: kettlebell(grip) });
};
const gobletFront = ({ e }) => {
  const w = mix(45, 15, e), y = mix(158, 163, e), arms = [-1, 1].map((s) => `M${120 + s * 17} 106L${120 + s * 29} 132L${120 + s * 9} 123`).join("");
  return front({ neck: [120, 101], hip: [120, 160], leftArm: { hand: [113, 122], elbow: [93, 131] }, rightArm: { hand: [127, 122], elbow: [147, 131] },
    leftLeg: { ankle: [92, 198], knee: [120 - w, y] }, rightLeg: { ankle: [148, 198], knee: [120 + w, y] } })
    + kettlebell([120, 116]) // the arms again, in front of the kettlebell
    + `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${arms}" stroke="#f3f1ec" stroke-width="17"/><path d="${arms}" stroke="#1d2128" stroke-width="12"/></g>`;
};
const rdl = ({ d, e }) => {
  const hip = mixP([113, 110], [90, 120], d), torso = mix(88, 18, d), hand = plus(at(hip, torso, 60), mix(11, -11, d), 61);
  return side({ hip, torso, head: torso - 38 * e, curve: 34 * e, farLeg: { ankle: [122, 198] }, nearLeg: { ankle: [116, 198] },
    farArm: { hand: plus(hand, 6, 1), bend: "r" }, nearArm: { hand, bend: "r" } }) + dumbbell(plus(hand, 1, 5));
};
const splitSquat = ({ d, e }) => {
  const hip = mixP([112, 114], [104, 146], d), torso = mix(87, 84, d) - 32 * e, hand = plus(at(hip, torso, 60), -2, 63.5);
  return bench(16, 72, 160) + side({ hip, torso, farLeg: { ankle: [54, 152], bend: "d", foot: 180, flip: true }, nearLeg: { ankle: [140, 198] },
    farArm: { hand: plus(hand, 9, -1) }, nearArm: { hand, bend: "l" } }) + dumbbell(plus(hand, 0, 4));
};
const row = ({ d, e }) => {
  const hip = [92, 114], shoulder = at(hip, 10, 60), elbow = at(shoulder, mix(268, 157, d), 33), hand = plus(elbow, mix(-1, 3, d), 31);
  return bench(54, 190, 160) + side({ hip, torso: 10, head: 10 - 34 * e, curve: 36 * e, farLeg: { ankle: [78, 152], knee: [118, 151], foot: 180, flip: true },
    nearLeg: { ankle: [88, 198] }, farArm: { hand: [164, 153], bend: "r" }, nearArm: { hand, elbow } }) + dumbbell(plus(hand, 0, 4));
};
/** On the ball of the foot at the edge of a step: the ankle turns around the toes. */
const calfRaise = ({ d, e }) => {
  const f = mix(16, -48, d), c = Math.cos((f * Math.PI) / 180), s = Math.sin((f * Math.PI) / 180);
  const ankle = [116 - (16 * c + 4 * s), 183 - (4 * c - 16 * s)], x = mix(105, 108, d);
  const hip = [x, ankle[1] - Math.sqrt(89.8 ** 2 - (x - ankle[0]) ** 2) + 13 * e];
  return `<path class="wall" d="M176 4V206"/>` + box(108, 158, 188)
    + side({ hip, torso: 90, farArm: { hand: [168, 42], bend: "d" }, farLeg: { ankle: plus(hip, -38, 72), bend: "r", foot: -50 }, nearLeg: { ankle, foot: f }, nearArm: { hand: plus(hip, -4, 3), bend: "l" } });
};
const pushUp = ({ d, e }) => {
  const ankle = [21.5, 185.6], slope = mix(18, 2, d), hip = at(ankle, slope - 9 * e, 89), torso = slope + 13 * e;
  return side({ hip, torso, nearLeg: { ankle, knee: at(ankle, slope - 9 * e, 43.5), foot: -72 }, farArm: { hand: [174, 201], bend: "l" }, nearArm: { hand: [168, 201], bend: "l" } });
};
/** From above, chest low: hands stay, the elbows open. */
const pushUpAbove = ({ e }) => {
  const elbow = (s) => plus([120 + s * 17, 50], s * 33 * Math.sin((mix(40, 88, e) * Math.PI) / 180), 33 * Math.cos((mix(40, 88, e) * Math.PI) / 180));
  return front({ neck: [120, 46], hip: [120, 108], leftArm: { hand: [84, 49], elbow: elbow(-1) }, rightArm: { hand: [156, 49], elbow: elbow(1) },
    leftLeg: { ankle: [112, 197], knee: [111.5, 154], foot: -90, flip: false }, rightLeg: { ankle: [128, 197], knee: [128.5, 154], foot: -90 } });
};
/** d > 0: far arm and near leg; d < 0: the other side. */
const deadBug = ({ d, e }) => {
  const hip = [122, 194], shoulder = [62, 194], a = Math.max(0, d), b = Math.max(0, -d);
  const leg = (k, dx) => { const knee = at(hip, mix(82, 11, k), 46); return { knee: plus(knee, dx * (1 - k), 0), ankle: plus(at(knee, mix(4, -4, k), 43), dx * (1 - k), 0), foot: 80 }; };
  return side({ hip, torso: 180, curve: 34 * e, farArm: { hand: at(shoulder, mix(79, 163, a), 63), bend: a > 0.5 ? "u" : "r" }, farLeg: leg(b, 4), nearLeg: leg(a, 0),
    nearArm: { hand: at(shoulder, mix(87, 166, b), 63), bend: b > 0.5 ? "u" : "r" } });
};
const sidePlank = ({ d }) => {
  const ankle = [18.8, 198.5], elbow = [164, 199], leg = mix(3.5, 13, d), hip = at(ankle, leg, 89), shoulder = joint(hip, elbow, 60, 33.5, "u");
  return side({ hip, torso: angleOf(hip, shoulder), farArm: { elbow, hand: [196, 201] }, nearLeg: { ankle, knee: at(ankle, leg, 43.5), foot: 40 }, nearArm: { hand: plus(shoulder, 2, -63.5), bend: "r" } });
};
/** Ankle of a walking leg relative to the hip: on the ground for 60 % of the cycle, then swinging forward. */
function stride(w) {
  const p = ((w % 1) + 1) % 1;
  if (p < 0.6) { const k = p / 0.6, lift = Math.max(0, (k - 0.7) / 0.3); return { x: mix(25, -25, k), y: 198 - 5 * lift, foot: mix(8, 0, Math.min(1, k * 6)) - 27 * lift }; }
  const k = (p - 0.6) / 0.4, s = (1 - Math.cos(Math.PI * k)) / 2;
  return { x: mix(-25, 25, s), y: mix(193, 198, k) - 11 * Math.sin(Math.PI * k), foot: mix(-27, 8, s) };
}
const carrySide = ({ w }) => {
  const near = stride(w), far = stride(w + 0.5), hip = [112, 113.5 - 1.5 * Math.cos(4 * Math.PI * (w - 0.3))];
  const leg = (s) => ({ ankle: [hip[0] + s.x, s.y], foot: s.foot });
  return side({ hip, torso: 90, farLeg: leg(far), nearLeg: leg(near), farArm: { hand: [hip[0] + near.x * 0.95, hip[1] - 2 - Math.abs(near.x) * 0.12], bend: "l" }, nearArm: { hand: plus(hip, -2, 4), bend: "l" } })
    + kettlebell(plus(hip, -2, 3));
};
const carryFront = ({ e }) => {
  const hip = [120 - 5 * e, 109], lean = 15 * e, neck = at(hip, 90 - lean, 62);
  const shoulder = (s) => plus(neck, s * 17, 4 + s * 17 * Math.sin((lean * Math.PI) / 180)), hand = plus(shoulder(1), 8, 62);
  return front({ neck, hip, head: 90 - lean * 0.7, tilt: lean, leftArm: { hand: plus(shoulder(-1), -11, 60), bend: "l" }, rightArm: { hand, bend: "r" },
    leftLeg: { ankle: [106, 198], bend: "l" }, rightLeg: { ankle: [134, 198] } }) + kettlebell(plus(hand, 0, -1));
};

// ---------- scenes ----------
// view: a pose above (label shown if it is not the side view); cue: number of the technique point, in the order of the app;
// wrong: [from, to, text] shows the mistake in red before the cue; beside: distance of a line from the body (0 = through it);
// mark: replaces the marker from icon-focus.mjs, a list of { on | line | arrow | arc, o? } depending on joints and pose.
const FRONT = "Von vorn", ABOVE = "Von oben";

export default {
  "goblet-squat": {
    title: "Goblet Squat", lead: "Kettlebell nah vor der Brust halten und zwischen die Beine setzen.", view: gobletSide,
    intro: { dur: 3.3, d: reps(rep(0.5, 1.2, 0.15, 0.95)) },
    cues: [
      { dur: 3.6 },
      { dur: 4.2, d: [[0, 0], [0.2, 0], [3, 1]] },
      { dur: 6.2, view: gobletFront, label: FRONT, d: [[0, 1]], e: mistake(0.5, 0.7, 1.4, 1), wrong: [0.7, 2.9, "Die Knie fallen nach innen."], say: "In Richtung der Zehen drücken.",
        mark: (j, p, bad) => ["far knee", "knee"].map((k, i) => ({ arrow: plus(j[k], (i ? 1 : -1) * (bad ? 38 : 14), 0), angle: (i ? 0 : 180) + (bad ? 180 : 0) })) },
    ],
    outro: { dur: 6.4, d: [[0, 1], [0.2, 1], [1.3, 0], ...rep(1.6, 1.3, 0.2, 1)] },
  },
  "rdl-kh": {
    title: "Rumänisches Kreuzheben", lead: "Hüfte nach hinten schieben, Hanteln nah an den Beinen bis knapp unters Knie.", view: rdl,
    intro: { dur: 3.6, d: reps(rep(0.4, 1.4, 0.2, 1.1)) },
    cues: [
      { dur: 3.4 },
      { dur: 6, d: [[0, 0], [0.2, 0], [1.6, 1]], e: mistake(0.3, 1.2, 1.3, 0.9), wrong: [0.5, 2.8, "Der Rücken wird rund."] },
      { dur: 4.4, d: [[0, 1], [0.2, 1], [1.3, 0], [1.6, 0], [3.2, 1]] },
      { dur: 3.8, d: [[0, 1], [0.8, 1], [2.4, 0]] },
    ],
    outro: { dur: 6.4, d: reps(rep(0.2, 1.4, 0.2, 1.1), rep(3.1, 1.4, 0.2, 1.1)) },
  },
  "bulgarian-split-squat": {
    title: "Bulgarian Split Squat", lead: "Hinterer Fuß auf der Bank, senkrecht absenken, das vordere Bein arbeitet.", view: splitSquat,
    intro: { dur: 3.4, d: reps(rep(0.4, 1.3, 0.2, 1.1)) },
    cues: [
      { dur: 6, d: [[0, 0], [0.2, 0], [1.5, 1]], e: mistake(0.3, 1.1, 1.3, 0.9), wrong: [0.5, 2.7, "Der Oberkörper kippt nach vorn."] },
      { dur: 4.2, d: [[0, 1], [0.4, 1], [1.5, 0], [1.7, 0], [3, 1]] },
      { dur: 3.6, d: [[0, 1], [0.8, 1], [2, 0]] },
      { dur: 3.8, d: [[0, 0], [0.5, 0], [1.8, 1], [2.1, 1], [3.2, 0]] },
    ],
    outro: { dur: 6.4, d: reps(rep(0.2, 1.3, 0.2, 1.1), rep(3, 1.3, 0.2, 1.1)) },
  },
  "kh-rudern": {
    title: "Einarmiges KH-Rudern", lead: "Hand und Knie auf der Bank, die Hantel zur Hüfte ziehen.", view: row,
    intro: { dur: 3.6, d: reps(rep(0.4, 0.9, 0.6, 1.2)) },
    cues: [
      { dur: 5.6, e: mistake(0.3, 0.8, 1.4, 0.9), wrong: [0.5, 2.6, "Der Rücken wird rund."] },
      { dur: 4.6, d: reps(rep(0.4, 1, 1.2, 1.4)) },
      { dur: 4, d: reps(rep(0.4, 0.9, 0.6, 1.3)) },
    ],
    outro: { dur: 6.6, d: reps(rep(0.2, 0.9, 0.8, 1.2), rep(3.3, 0.9, 0.8, 1.2)) },
  },
  "wadenheben-stehend": {
    title: "Wadenheben stehend", lead: "Einbeinig auf der Stufe, Ferse tief absenken und ganz hoch.", view: calfRaise, scale: 0.86, dx: 6,
    intro: { dur: 3.8, d: reps(rep(0.4, 0.8, 0.8, 1.2)) },
    cues: [
      { dur: 4.6, d: reps(rep(0.4, 1, 1.2, 1.5)) },
      { dur: 5.8, d: [[0, 0], [3.4, 0], [4.4, 1]], e: mistake(0.3, 0.8, 1.4, 0.8), wrong: [0.5, 2.6, "Das Knie beugt sich und gibt Schwung."] },
      { dur: 4, d: [[0, 1], [0.5, 1], [1.8, 0], [2.3, 0], [3.2, 1]] },
    ],
    outro: { dur: 6.6, d: [[0, 1], [0.3, 1], [1.5, 0], ...rep(2, 0.8, 1, 1.3)] },
  },
  "liegestuetz": {
    title: "Liegestütz", lead: "Den ganzen Körper wie ein Brett bewegen, Brust fast bis zum Boden.", view: pushUp,
    intro: { dur: 3.4, d: reps(rep(0.4, 1.3, 0.15, 0.95)) },
    cues: [
      { dur: 5.6, e: mistake(0.3, 0.8, 1.4, 0.8), wrong: [0.5, 2.6, "Die Hüfte hängt durch."] },
      { dur: 6, view: pushUpAbove, label: ABOVE, noFloor: true, e: mistake(0.4, 0.8, 1.5, 0.9), wrong: [0.6, 2.8, "Die Ellbogen stehen seitlich ab."],
        mark: (j) => [{ arc: j["far shoulder"], to: j["far elbow"], side: -1 }, { arc: j.shoulder, to: j.elbow, side: 1 }] },
      { dur: 4, d: reps(rep(0.7, 1.3, 0.2, 1)) },
    ],
    outro: { dur: 6.2, d: reps(rep(0.2, 1.3, 0.15, 1), rep(3, 1.3, 0.15, 1)) },
  },
  "dead-bug": {
    title: "Dead Bug", lead: "Auf dem Rücken liegen, Arm und Gegenbein langsam strecken.", view: deadBug, scale: 0.92, dx: 4,
    intro: { dur: 3.8, d: reps(rep(0.4, 1.4, 0.2, 1.2)) },
    cues: [
      { dur: 6.2, d: [[0, 0], [0.2, 0], [1.6, 1]], e: mistake(0.5, 1.1, 1.3, 0.9), wrong: [0.7, 3, "Der untere Rücken hebt ab."], beside: 15 },
      { dur: 4.4, d: [[0, 1], [0.2, 1], [1.3, 0], [1.5, 0], [3.3, 1]] },
      { dur: 5, d: [[0, 1], [0.6, 1], [1.9, 0], [2.1, 0], [3.7, -1]],
        mark: (j, { d }) => (d > 0 ? ["far hand", "ankle"] : ["hand", "far ankle"]).map((on) => ({ on, r: 11, o: Math.min(1, Math.abs(d) * 1.6) })) },
    ],
    outro: { dur: 6.8, d: [[0, -1], [0.2, -1], [1.5, 0], [1.7, 0], [3.1, 1], [3.3, 1], [4.5, 0]] },
  },
  "seitstuetz": {
    title: "Seitstütz", lead: "Auf den Unterarm stützen, Hüfte anheben und halten.", view: sidePlank,
    intro: { dur: 3.4, d: [[0, 0], [0.6, 0], [1.7, 1]] },
    cues: [
      { dur: 3.8, d: [[0, 1]] },
      { dur: 5.8, d: [[0, 1], [0.3, 1], [1.2, 0.15], [2.6, 0.15], [3.5, 1]], wrong: [0.6, 2.7, "Die Hüfte sinkt ab."] },
      { dur: 4, d: [[0, 1]] },
    ],
    outro: { dur: 6, d: [[0, 1], [0.3, 1], [1.4, 0], [1.8, 0], [2.9, 1]] },
  },
  "suitcase-carry": {
    title: "Suitcase Carry", lead: "Das Gewicht nur in einer Hand tragen und aufrecht gehen.", view: carrySide, scale: 0.95, walks: 0.85,
    intro: { dur: 3.4 },
    cues: [
      { dur: 6, view: carryFront, label: FRONT, e: mistake(0.4, 0.9, 1.4, 0.9), wrong: [0.7, 2.9, "Der Körper neigt sich zum Gewicht."], beside: 0 },
      { dur: 4, view: carryFront, label: FRONT, beside: 0, mark: () => [{ line: ["far shoulder", "shoulder"], extend: 14 }] },
      { dur: 4 },
    ],
    outro: { dur: 5.6 },
  },
};
