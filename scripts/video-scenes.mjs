// The technique videos: how each exercise moves, and what is shown while each point from icon-focus.mjs is on screen.
// Pose coordinates as in build-icons.mjs. d = progress of the movement (0 start, 1 end), e = size of the mistake shown
// (err names it if a pose knows several), w = walking phase. Tracks are [seconds, value] pairs; values ease between them.
import { at, bench, box, dumbbell, front, joint, kettlebell, leg, plate, side, wall } from "./icon-rig.mjs";

const mix = (a, b, k) => a + (b - a) * k;
const mixP = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
const plus = ([x, y], dx, dy) => [x + dx, y + dy];
/** Hand of a straight arm (62 long) at the given x: keeps a load on its vertical path. */
const hang = (shoulder, x, long = 62) => [x, shoulder[1] + Math.sqrt(long ** 2 - (x - shoulder[0]) ** 2)];
const angleOf = (a, b) => (Math.atan2(a[1] - b[1], b[0] - a[0]) * 180) / Math.PI;
const straight = (hand) => ({ hand, bend: "none" });
/** Ankle and sole angle of a foot that turns around its toes. */
function onToes(toes, f) {
  const c = Math.cos((f * Math.PI) / 180), s = Math.sin((f * Math.PI) / 180);
  return { ankle: [toes[0] - (16 * c + 4 * s), toes[1] - (4 * c - 16 * s)], foot: f };
}

/** One repetition starting at s: there, hold, back. */
const rep = (s, there, hold, back) => [[s, 0], [s + there, 1], [s + there + hold, 1], [s + there + hold + back, 0]];
/** The same for a movement that starts and ends at 1. */
const repDown = (s, there, hold, back) => rep(s, there, hold, back).map(([t, v]) => [t, 1 - v]);
const reps = (...list) => [[0, list[0][0][1]], ...list.flat()];
/** The mistake grows, stays, and is corrected. */
const mistake = (s, grow, stay, fix) => [[0, 0], [s, 0], [s + grow, 1], [s + grow + stay, 1], [s + grow + stay + fix, 0]];

// ---------- poses: Einheit A ----------
const gobletSide = ({ d, e }) => {
  const ankle = [118, 198], knee = at(ankle, mix(86, 69, d), 44), hip = at(knee, mix(97, 181, d) + 9 * e, 46), torso = mix(87, 69, d) - 17 * e;
  const shoulder = at(hip, torso, 60), grip = plus(shoulder, 27, 5), head = mix(88, 76, d) - 32 * e;
  return side({ hip, torso, head, curve: 32 * e, farLeg: { ankle: [126, 198], knee: plus(knee, 8, 0) }, nearLeg: { ankle, knee },
    farArm: { hand: plus(grip, 1, 5) }, nearArm: { hand: plus(grip, -4, 7) }, between: kettlebell(grip) });
};
const gobletFront = ({ e }) => {
  const w = mix(45, 15, e), y = mix(158, 163, e), arms = [-1, 1].map((s) => `M${120 + s * 17} 106L${120 + s * 29} 132L${120 + s * 9} 123`).join("");
  return front({ neck: [120, 101], hip: [120, 160], leftArm: { hand: [113, 122], elbow: [93, 131] }, rightArm: { hand: [127, 122], elbow: [147, 131] },
    leftLeg: { ankle: [92, 198], knee: [120 - w, y] }, rightLeg: { ankle: [148, 198], knee: [120 + w, y] } })
    + kettlebell([120, 116]) // the arms again, in front of the kettlebell
    + `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${arms}" stroke="#f3f1ec" stroke-width="17"/><path d="${arms}" stroke="#1d2128" stroke-width="12"/></g>`;
};
/** The dumbbells travel in a vertical line over the middle of the feet. err "far": they drift away from the legs. */
const rdl = ({ d, e, err }) => {
  const hip = mixP([120, 110], [90, 120], d), torso = mix(88, 18, d), round = err === "far" ? 0 : e, away = err === "far" ? e : 0;
  const shoulder = at(hip, torso, 60), hand = hang(shoulder, mix(132, 136, d) + 31 * away), load = plus(hand, 1, 5);
  return side({ hip, torso, head: torso - 38 * round, curve: 34 * round, bar: away ? undefined : load, farLeg: { ankle: [130, 198] }, nearLeg: { ankle: [124, 198] },
    farArm: straight(plus(hand, 5, 0)), nearArm: straight(hand) }) + dumbbell(load);
};
const splitSquat = ({ d }) => {
  const hip = mixP([112, 114], [103, 146], d), torso = mix(86, 77, d), hand = plus(at(hip, torso, 60), -1, 63.5);
  return bench(16, 72, 160) + side({ hip, torso, farLeg: { ankle: [54, 152], bend: "d", foot: 180, flip: true }, nearLeg: { ankle: [140, 198] },
    farArm: straight(plus(hand, 9, -2)), nearArm: straight(hand) }) + dumbbell(plus(hand, 0, 4));
};
const weightEnd = ([x, y]) => `<rect class="load" x="${x - 9}" y="${y - 7}" width="18" height="18" rx="4"/>`; // dumbbell seen from its end
/** From the front, low: the thigh of the rear leg points down, its shin is hidden behind it. */
const splitFront = ({ e }) => bench(82, 158, 160) + `<path d="M111 146V186" fill="none" stroke="#a9aba9" stroke-width="17" stroke-linecap="round"/>`
  + front({ neck: [120, 85], hip: [120, 146], leftArm: { hand: [92, 150], bend: "l" }, rightArm: { hand: [148, 150], bend: "r" }, rightLeg: { ankle: [131, 198], knee: [mix(133, 108, e), 154] } })
  + weightEnd([92, 152]) + weightEnd([148, 152]);
const row = ({ d, e }) => {
  const hip = [92, 114], shoulder = at(hip, 10, 60), elbow = at(shoulder, mix(268, 157, d), 33), hand = plus(elbow, mix(-1, 3, d), 31);
  return bench(38, 184, 168) + side({ hip, torso: 10, head: 10 - 34 * e, curve: 36 * e, farLeg: { ankle: [56, 161], knee: [99, 160], foot: 180, flip: true },
    nearLeg: { ankle: [88, 198] }, farArm: straight([156, 163]), nearArm: { hand, elbow } }) + dumbbell(plus(hand, 0, 4));
};
/** On the ball of the foot at the edge of a step. */
const calfRaise = ({ d, e }) => {
  const foot = onToes([116, 183], mix(16, -48, d)), x = mix(105, 108, d);
  const hip = [x, foot.ankle[1] - Math.sqrt(89.8 ** 2 - (x - foot.ankle[0]) ** 2) + 13 * e], hand = plus(hip, -4, 3);
  return `<path class="wall" d="M176 4V206"/>` + box(108, 158, 188)
    + side({ hip, torso: 90, farArm: { hand: [168, 42], bend: "d" }, farLeg: { ankle: plus(hip, -38, 72), bend: "r", foot: -50 }, nearLeg: foot, nearArm: straight(hand) }) + dumbbell(plus(hand, 0, 3));
};
const pushUp = ({ d, e }) => {
  const ankle = [21.5, 185.6], slope = mix(18, 2, d), hip = at(ankle, slope - 9 * e, 89), torso = slope + 13 * e;
  return side({ hip, torso, nearLeg: { ankle, bend: "none", foot: -72 }, farArm: { hand: [174, 201], bend: "l" }, nearArm: { hand: [168, 201], bend: "l" } });
};
/** From above, chest low: hands stay, the elbows open. */
const pushUpAbove = ({ e }) => {
  const a = (mix(45, 88, e) * Math.PI) / 180, elbow = (s) => [120 + s * (17 + 33 * Math.sin(a)), 50 + 33 * Math.cos(a)];
  return front({ neck: [120, 46], hip: [120, 108], leftArm: { hand: [82, 49], elbow: elbow(-1) }, rightArm: { hand: [158, 49], elbow: elbow(1) },
    leftLeg: { ankle: [112, 197], bend: "none", foot: -90, flip: false }, rightLeg: { ankle: [128, 197], bend: "none", foot: -90 } });
};
/** d > 0: far arm and near leg; d < 0: the other side. */
const deadBug = ({ d, e }) => {
  const hip = [122, 194], shoulder = [62, 194], a = Math.max(0, d), b = Math.max(0, -d);
  const legAt = (k, dx) => { const knee = at(hip, mix(82, 5, k), 46); return { knee: plus(knee, dx * (1 - k), 0), ankle: plus(at(knee, mix(4, 3, k), 43), dx * (1 - k), 0), foot: 80 }; };
  return side({ hip, torso: 180, curve: 34 * e, farArm: straight(at(shoulder, mix(79, 163, a), 63)), farLeg: legAt(b, 4), nearLeg: legAt(a, 0), nearArm: straight(at(shoulder, mix(87, 166, b), 63)) });
};
const sidePlank = ({ d }) => {
  const ankle = [18.8, 198.5], elbow = [164, 199], hip = at(ankle, mix(3.5, 13, d), 89), shoulder = joint(hip, elbow, 60, 33.5, "u");
  return side({ hip, torso: angleOf(hip, shoulder), farArm: { elbow, hand: [196, 201] }, nearLeg: { ankle, bend: "none", foot: 40 }, nearArm: straight(plus(shoulder, 2, -63.5)) });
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
  const legAt = (s) => ({ ankle: [hip[0] + s.x, s.y], foot: s.foot });
  return side({ hip, torso: 90, farLeg: legAt(far), nearLeg: legAt(near), farArm: { hand: [hip[0] + near.x * 0.95, hip[1] - 2 - Math.abs(near.x) * 0.12], bend: "l" }, nearArm: straight(plus(hip, -2, 4)) })
    + kettlebell(plus(hip, -2, 3));
};
const carryFront = ({ e }) => {
  const hip = [120 - 5 * e, 109], lean = 15 * e, neck = at(hip, 90 - lean, 62);
  const shoulder = (s) => plus(neck, s * 17, 4 + s * 17 * Math.sin((lean * Math.PI) / 180)), hand = plus(shoulder(1), 8, 62);
  return front({ neck, hip, head: 90 - lean * 0.7, tilt: lean, leftArm: { hand: plus(shoulder(-1), -11, 60), bend: "l" }, rightArm: { hand, bend: "r" },
    leftLeg: { ankle: [106, 198], bend: "l" }, rightLeg: { ankle: [134, 198] } }) + kettlebell(plus(hand, 0, -1));
};
/** Deadlift with a kettlebell that stands at mid-foot, d = 1 at the floor. one: beside the feet, in one hand. err "lean": leaning back at the top. */
const lift = (one) => ({ d, e, err }) => {
  const lean = err === "lean" ? e : 0, round = err === "lean" ? 0 : e;
  const hip = plus(mixP([120, 108.4], [82, 140], d), 5 * lean, 0), torso = mix(88, 30, d) + 17 * lean, shoulder = at(hip, torso, 60);
  const hand = hang(shoulder, mix(132, 134, d) - 5 * lean, 63), kb = kettlebell(hand);
  return side({ hip, torso, head: torso - 34 * round, curve: 36 * round, bar: hand, farLeg: { ankle: [128, 198] }, nearLeg: { ankle: [122, 198] },
    farArm: straight(one ? plus(shoulder, 12, 58) : plus(hand, 2, 0)), nearArm: straight(hand), between: one ? "" : kb }) + (one ? kb : "");
};

// ---------- poses: Einheit B ----------
const stepUp = ({ d }) => {
  const hip = [mix(106, 143, Math.min(1, d * 1.15)), mix(112, 62.4, d)], torso = mix(80, 89, d), hand = plus(at(hip, torso, 60), -3, 63.5), q = (a, b, c) => (1 - d) ** 2 * a + 2 * d * (1 - d) * b + d * d * c;
  return box(124, 194, 160) + side({ hip, torso, farLeg: { ankle: [q(88, 90, 138), q(197, 126, 152)], foot: -18 - 42 * Math.sin(Math.PI * Math.min(1, d * 1.1)) * (d < 0.91 ? 1 : 0) + 18 * d }, nearLeg: { ankle: [146, 152] },
    farArm: straight(plus(hand, 9, -1)), nearArm: straight(hand) }) + dumbbell(plus(hand, 0, 4));
};
/** From the front: the rear leg still stands behind the box. */
const stepFront = ({ e }) => leg("far", [111, 116], { ankle: [109, 197], bend: "none", flip: true }, "far ") + box(74, 166, 160)
  + front({ neck: [120, 55], hip: [120, 116], leftArm: { hand: [92, 120], bend: "l" }, rightArm: { hand: [148, 120], bend: "r" }, rightLeg: { ankle: [132, 152], knee: [mix(134, 109, e), 113] } })
  + weightEnd([92, 122]) + weightEnd([148, 122]);
/** The shoulders stay on the bench, the hip swings up. err "feet": too far from the bench; "arch": the lower back lifts instead. */
const hipThrust = ({ d, e, err }) => {
  const shoulder = [68, 140], arch = err === "arch" ? e : 0, feet = err === "feet" ? 24 * e : 0, a = mix(-37, -7.5, d) + 9 * arch;
  const hip = at(shoulder, a, 60), bar = plus(hip, 0, -26);
  return wall(2, 90) + bench(14, 82, 152) + side({ hip, torso: 180 + a, head: mix(136, 160, d) + 12 * arch, curve: 24 * arch, farLeg: { ankle: [176 + feet, 198], bend: "u" }, nearLeg: { ankle: [170 + feet, 198], bend: "u" },
    between: plate(bar, 25), nearArm: { hand: plus(bar, -2, 3), bend: "d" } });
};
const seatedCalf = ({ d, e }) => {
  const near = onToes([130.5, 187], mix(14, -45, d)), hip = [78, 142], knee = joint(hip, near.ankle, 46, 44, "u"), weight = plus(knee, mix(-18, 3, e), mix(-15, -14, e));
  return bench(28, 100, 154) + box(121, 168, 194) + side({ hip, torso: 88, farLeg: { ankle: plus(near.ankle, 6, 0), knee: plus(knee, 6, -1), foot: near.foot }, nearLeg: { ...near, knee }, nearArm: { hand: plus(weight, -5, -2), bend: "d" } })
    + dumbbell(weight);
};
/** From the front, forearms vertical all the way. err "tilt": they fall inwards. */
const press = ({ d, e }) => {
  const arm = (s) => { const elbow = at([120 + s * 17, 51], 90 - s * (90 - mix(-54, 76, d)), 33); return { elbow, hand: at(elbow, 90 - s * mix(1, 5, d) + s * 34 * e, 31) }; };
  const l = arm(-1), r = arm(1);
  return front({ neck: [120, 47], hip: [120, 109], leftArm: l, rightArm: r, leftLeg: { ankle: [106, 198], bend: "l" }, rightLeg: { ankle: [134, 198] } })
    + dumbbell(plus(l.hand, 0, -4)) + dumbbell(plus(r.hand, 0, -4));
};
const pressSide = ({ e }) => {
  const hip = [114 + 9 * e, 110], torso = 90 + 17 * e, hand = plus(at(hip, torso, 60), 4 + 8 * e, -62);
  return side({ hip, torso, head: 90 + 10 * e, headOverArm: true, farLeg: { ankle: [120, 198] }, nearLeg: { ankle: [112, 198] }, farArm: straight(plus(hand, 5, 0)), nearArm: straight(hand) }) + dumbbell(plus(hand, 0, -4));
};
/** Heels fixed, body straight: the length of the arms decides how far the chest is from the bar. err "near": feet closer. */
const invertedRow = ({ d, e, err }) => {
  const near = err === "near" ? e : 0, sag = err === "near" ? 0 : e, ankle = [30 + 20 * near, 193], hand = [150, 94], shoulder0 = joint(ankle, hand, 149, mix(62.5, 25, d), "d");
  const slope = angleOf(ankle, shoulder0), hip = at(ankle, slope - 8 * sag, 89), torso = slope + 12 * sag, shoulder = at(hip, torso, 60);
  return `<path class="wall" d="M236 60V206M150 90H236"/>` + side({ face: -1, hip, torso, nearLeg: { ankle, bend: "none", foot: 70 }, nearArm: { hand, elbow: joint(shoulder, hand, 33, 31, "l") } })
    + `<circle class="load" cx="150" cy="90" r="7"/>`;
};
/** d > 0: far arm and near leg; d < 0: the other side. err "high": lifted above the trunk. */
const birdDog = ({ d, e, err }) => {
  const hip = [90, 153], shoulder = at(hip, 11.5, 60), a = Math.max(0, d), b = Math.max(0, -d), high = err === "high" ? 22 * e : 0, sag = err === "high" ? 0 : e;
  const legAt = (k, dx) => { const knee = at(hip, mix(268, 173, k) - high * k, 46); return { knee: plus(knee, dx * (1 - k), 0), ankle: plus(at(knee, mix(180, 173, k) - high * k, 43), dx * (1 - k), 0), foot: mix(-180, -90, k) }; };
  const armAt = (k, x) => straight(at(shoulder, mix(x, 368, k) + high * k, mix(60, 63, k)));
  return side({ hip, torso: 11.5, head: 4 - 6 * sag + high * 0.6, curve: -30 * sag, farLeg: legAt(b, 6), nearLeg: legAt(a, 0), farArm: armAt(a, 274), nearArm: armAt(b, 270) });
};
/** Elbows slightly in front of the shoulders; d = 0: hips hanging. */
const hardPlank = ({ d }) => {
  const ankle = [16.8, 189.3], elbow = [175, 198], hip = at(ankle, mix(2.5, 9, d), 89), shoulder = joint(hip, elbow, 60, 33.8, "u");
  return side({ hip, torso: angleOf(hip, shoulder), nearLeg: { ankle, bend: "none", foot: -75 }, nearArm: { elbow, hand: [206, 201] } });
};

// ---------- scenes ----------
// view: a pose above, with a label if it is not the main view; cues: one scene per technique point, in the order of the app;
// wrong: [from, to, text] shows the mistake in red before the point; beside: distance of a line from the body (0 = through it);
// mark: replaces the marker from icon-focus.mjs, a list of { on | line | arrow | arc, o? } depending on joints and pose.
const FRONT = "Von vorn", ABOVE = "Von oben", SIDE = "Von der Seite";
const both = (a, b, more) => () => [a, b].map((on) => ({ on, ...more }));
/** Arrows at the knee: red where it falls to, green where it belongs. */
const kneeArrow = (j, p, bad) => [{ arrow: plus(j.knee, bad ? 38 : 15, 0), angle: bad ? 180 : 0 }];
const roundBack = "Der Rücken wird rund.";

export default {
  // ---------- Einheit 1A ----------
  "goblet-squat": {
    title: "Goblet Squat", lead: "Kettlebell eng vor der Brust halten und zwischen die Beine setzen.", view: gobletSide,
    intro: { dur: 3.3, d: reps(rep(0.5, 1.2, 0.15, 0.95)) },
    cues: [
      { dur: 4.4, d: [[0, 0], [2.9, 0], [4.2, 1]] },
      { dur: 6.4, view: gobletFront, label: FRONT, e: mistake(0.5, 0.7, 1.4, 1), wrong: [0.7, 2.9, "Die Knie fallen nach innen."],
        mark: (j, p, bad) => ["far knee", "knee"].map((k, i) => ({ arrow: plus(j[k], (i ? 1 : -1) * (bad ? 38 : 14), 0), angle: (i ? 0 : 180) + (bad ? 180 : 0) })) },
      { dur: 4.6, d: [[0, 1], [0.3, 1], [1.3, 0], [1.6, 0], [3.4, 1]] },
      { dur: 6.2, e: mistake(0.4, 0.9, 1.3, 0.9), wrong: [0.6, 2.8, "Zu tief: unten wird der Rücken rund."], mark: (j, p, bad) => [bad ? { line: ["hip", "neck"] } : { on: "hip" }] },
    ],
    outro: { dur: 6.4, d: [[0, 1], [0.2, 1], [1.3, 0], ...rep(1.6, 1.3, 0.2, 1)] },
  },
  "rdl-kh": {
    title: "Rumänisches Kreuzheben", lead: "Hüfte nach hinten schieben, bis die Hanteln knapp unter den Knien sind.", view: rdl,
    intro: { dur: 3.6, d: reps(rep(0.4, 1.4, 0.2, 1.1)) },
    cues: [
      { dur: 4, d: [[0, 0], [0.4, 0], [2.2, 1], [2.9, 1], [3.9, 0]] },
      { dur: 6, d: [[0, 0], [0.2, 0], [1.6, 1]], e: mistake(0.3, 1.2, 1.3, 0.9), wrong: [0.5, 2.8, roundBack] },
      { dur: 6, err: "far", e: mistake(0.3, 0.8, 1.3, 0.8), wrong: [0.5, 2.5, "Die Hanteln hängen weit vor den Beinen."], d: [[0, 1], [3.6, 1], [5, 0]] },
      { dur: 4.2, d: reps(rep(0.4, 1.6, 0.2, 1.4)) },
      { dur: 3.6 },
    ],
    outro: { dur: 6.4, d: reps(rep(0.2, 1.4, 0.2, 1.1), rep(3.1, 1.4, 0.2, 1.1)) },
  },
  "bulgarian-split-squat": {
    title: "Bulgarian Split Squat", lead: "Hinterer Fuß auf der Bank, senkrecht absenken, das vordere Bein arbeitet.", view: splitSquat,
    intro: { dur: 3.4, d: reps(rep(0.4, 1.3, 0.2, 1.1)) },
    cues: [
      { dur: 4.4, d: [[0, 0], [1.4, 0], [2.9, 1]] },
      { dur: 6.4, view: splitFront, label: FRONT, e: mistake(0.5, 0.8, 1.3, 0.9), wrong: [0.7, 2.8, "Das Knie fällt nach innen."], mark: kneeArrow },
      { dur: 4.4, d: [[0, 1], [0.3, 1], [1.4, 0], [1.6, 0], [3, 1]] },
      { dur: 4.4, d: [[0, 1], [0.8, 1], [2, 0], [2.2, 0], [3.4, 1]] },
    ],
    outro: { dur: 6.4, d: [[0, 1], [0.2, 1], [1.3, 0], ...rep(1.6, 1.3, 0.2, 1.1)] },
  },
  "kh-rudern": {
    title: "Einarmiges KH-Rudern", lead: "Hand und Knie auf der Bank, die Hantel zur Hüfte ziehen.", view: row,
    intro: { dur: 3.6, d: reps(rep(0.4, 0.9, 0.6, 1.2)) },
    cues: [
      { dur: 5.8, e: mistake(0.3, 0.8, 1.4, 0.9), wrong: [0.5, 2.6, roundBack] },
      { dur: 4.6, d: reps(rep(0.4, 1, 1.2, 1.4)) },
      { dur: 4.2, d: reps(rep(0.4, 0.9, 0.8, 1.3)) },
      { dur: 3.8 },
    ],
    outro: { dur: 6.6, d: reps(rep(0.2, 0.9, 0.8, 1.2), rep(3.3, 0.9, 0.8, 1.2)) },
  },
  "wadenheben-stehend": {
    title: "Wadenheben stehend", lead: "Einbeinig auf der Stufe, Ferse tief absenken und ganz hoch.", view: calfRaise, scale: 0.86, dx: 6,
    intro: { dur: 3.8, d: reps(rep(0.4, 0.8, 0.8, 1.2)) },
    cues: [
      { dur: 4.8, d: [[0, 0], [1.2, 0], [2.2, 1], [3.2, 1], [4.5, 0]] },
      { dur: 4, d: [[0, 0], [0.5, 0], [1.5, 1]] },
      { dur: 6.4, d: [[0, 1], [0.7, 0], [4, 0], [5, 1]], e: mistake(0.7, 0.8, 1.4, 0.8), wrong: [0.9, 3, "Das Knie beugt sich und gibt Schwung."] },
      { dur: 4.4, d: [[0, 1], [0.5, 1], [1.8, 0], [2.3, 0], [3.2, 1]] },
    ],
    outro: { dur: 6.6, d: [[0, 1], [0.3, 1], [1.5, 0], ...rep(2, 0.8, 1, 1.3)] },
  },
  "liegestuetz": {
    title: "Liegestütz", lead: "Den ganzen Körper wie ein Brett bewegen, Brust fast bis zum Boden.", view: pushUp,
    intro: { dur: 3.4, d: reps(rep(0.4, 1.3, 0.15, 0.95)) },
    cues: [
      { dur: 5.8, e: mistake(0.3, 0.8, 1.4, 0.8), wrong: [0.5, 2.6, "Die Hüfte hängt durch."] },
      { dur: 6.2, view: pushUpAbove, label: ABOVE, noFloor: true, e: mistake(0.4, 0.8, 1.5, 0.9), wrong: [0.6, 2.8, "Die Ellbogen stehen seitlich ab."],
        mark: (j) => [{ arc: j["far shoulder"], to: j["far elbow"], side: -1 }, { arc: j.shoulder, to: j.elbow, side: 1 }] },
      { dur: 4.2, d: reps(rep(0.7, 1.3, 0.2, 1)) },
    ],
    outro: { dur: 6.2, d: reps(rep(0.2, 1.3, 0.15, 1), rep(3, 1.3, 0.15, 1)) },
  },
  "dead-bug": {
    title: "Dead Bug", lead: "Auf dem Rücken liegen, Arm und Gegenbein langsam strecken.", view: deadBug, scale: 0.92, dx: 4,
    intro: { dur: 3.8, d: reps(rep(0.4, 1.4, 0.2, 1.2)) },
    cues: [
      { dur: 6.4, d: [[0, 0], [0.2, 0], [1.6, 1]], e: mistake(0.5, 1.1, 1.3, 0.9), wrong: [0.7, 3, "Der untere Rücken hebt ab."], beside: 15 },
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
      { dur: 3.8 },
      { dur: 5.8, d: [[0, 1], [0.3, 1], [1.2, 0.15], [2.6, 0.15], [3.5, 1]], wrong: [0.6, 2.7, "Die Hüfte sinkt ab."] },
      { dur: 4 },
    ],
    outro: { dur: 6, d: [[0, 1], [0.3, 1], [1.4, 0], [1.8, 0], [2.9, 1]] },
  },
  "suitcase-carry": {
    title: "Suitcase Carry", lead: "Das Gewicht nur in einer Hand tragen und aufrecht gehen.", view: carrySide, scale: 0.95, walks: 0.85,
    intro: { dur: 3.4 },
    cues: [
      { dur: 7.4, view: lift(true), d: [[0, 1], [4.6, 1], [6, 0]], e: [[0, 1], [2, 1], [3, 0]], wrong: [0.4, 2.3, "Mit rundem Rücken aufheben."],
        mark: (j, p, bad) => [bad ? { line: ["hip", "neck"] } : { on: "hand", r: 11 }] },
      { dur: 6, view: carryFront, label: FRONT, e: mistake(0.4, 0.9, 1.4, 0.9), wrong: [0.7, 2.9, "Der Körper neigt sich zum Gewicht."], beside: 0 },
      { dur: 4, view: carryFront, label: FRONT, beside: 0, mark: () => [{ line: ["far shoulder", "shoulder"], extend: 14 }] },
      { dur: 4 },
    ],
    outro: { dur: 5.6 },
  },

  // ---------- Einheit 1B ----------
  "kb-kreuzheben": {
    title: "Kettlebell-Kreuzheben", lead: "Hüfte nach hinten, Kettlebell greifen und den Boden wegdrücken.", view: lift(false),
    intro: { dur: 3.8, d: reps(repDown(0.6, 1.1, 0.3, 1.3)) },
    cues: [
      { dur: 4 },
      { dur: 6, e: mistake(0.3, 0.9, 1.4, 0.9), wrong: [0.5, 2.7, roundBack] },
      { dur: 4.4, d: [[0, 1], [0.9, 1], [2.3, 0]] },
      { dur: 6, err: "lean", e: mistake(0.3, 0.8, 1.3, 0.8), wrong: [0.5, 2.5, "Oben nach hinten gelehnt."], mark: (j, p, bad) => [bad ? { line: ["hip", "neck"] } : { on: "hip" }] },
    ],
    outro: { dur: 6.6, d: [[0, 0], [0.2, 0], [1.6, 1], [1.8, 1], [2.9, 0], [3.2, 0], [4.6, 1], [4.8, 1], [5.9, 0]] },
  },
  "step-up": {
    title: "Step-up", lead: "Nur mit dem oberen Bein hochdrücken und langsam wieder absenken.", view: stepUp, scale: 0.84, dx: -10,
    intro: { dur: 4.4, d: reps(rep(0.4, 1.2, 0.3, 1.9)) },
    cues: [
      { dur: 3.8 },
      { dur: 6.4, view: stepFront, label: FRONT, e: mistake(0.5, 0.8, 1.3, 0.9), wrong: [0.7, 2.8, "Das Knie fällt nach innen."], mark: kneeArrow },
      { dur: 5.2, d: reps(rep(0.5, 1.3, 0.4, 2.1)) },
      { dur: 4.4, d: [[0, 0], [0.3, 0], [1.6, 1]] },
    ],
    outro: { dur: 6.4, d: [[0, 1], [0.2, 1], [2.2, 0], [2.6, 0], [3.8, 1]] },
  },
  "hip-thrust": {
    title: "Hip Thrust", lead: "Schultern an der Bank, Hüfte hoch, bis der Oberkörper waagerecht ist.", view: hipThrust,
    intro: { dur: 3.6, d: reps(rep(0.4, 1.1, 0.5, 1.1)) },
    cues: [
      { dur: 4.2 },
      { dur: 6.6, d: [[0, 0], [0.2, 0], [1.2, 1]], err: "feet", e: [[0, 1], [2.9, 1], [3.8, 0]], wrong: [0.5, 2.9, "Die Füße stehen zu weit vorn."], mark: (j) => [{ line: ["ankle", "knee"] }], beside: -14 },
      { dur: 6.2, err: "arch", e: mistake(0.3, 0.8, 1.4, 0.9), wrong: [0.5, 2.6, "Hohlkreuz: der untere Rücken hebt."], beside: -19, mark: (j, p, bad) => [{ line: bad ? ["shoulder", "hip"] : ["shoulder", "hip", "knee"] }] },
      { dur: 4.2, d: [[0, 1], [0.5, 1], [1.6, 0], [1.9, 0], [3, 1]] },
      { dur: 3.6, d: [[0, 1], [0.3, 1], [1.4, 0]] },
    ],
    outro: { dur: 6.4, d: reps(rep(0.2, 1.1, 0.7, 1.1), rep(3.3, 1.1, 0.7, 1.1)) },
  },
  "wadenheben-sitzend": {
    title: "Wadenheben sitzend", lead: "Fersen tief absenken und ganz hochdrücken, das Gewicht liegt auf den Beinen.", view: seatedCalf,
    intro: { dur: 3.8, d: reps(rep(0.4, 0.8, 0.8, 1.2)) },
    cues: [
      { dur: 4.2 },
      { dur: 5, d: [[0, 0], [1.2, 0], [2.2, 1], [3.2, 1], [4.6, 0]] },
      { dur: 6, e: mistake(0.3, 0.8, 1.4, 0.8), wrong: [0.5, 2.6, "Die Hantel drückt auf die Kniescheibe."],
        mark: (j, p, bad) => [{ on: bad ? "knee" : plus(j.knee, -18, -7) }] },
    ],
    outro: { dur: 6.6, d: reps(rep(0.2, 0.8, 1, 1.2), rep(3.4, 0.8, 1, 1.2)) },
  },
  "schulterdruecken": {
    title: "Schulterdrücken", lead: "Stehend die Hanteln senkrecht über den Kopf drücken.", view: press, scale: 0.8,
    intro: { dur: 3.6, d: reps(rep(0.4, 1, 0.3, 1.3)) },
    cues: [
      { dur: 6.2, view: pressSide, label: SIDE, e: mistake(0.4, 0.9, 1.4, 0.9), wrong: [0.6, 2.8, "Der Körper weicht ins Hohlkreuz aus."], mark: () => [{ line: ["hip", "neck"] }] },
      { dur: 6.2, e: mistake(0.4, 0.8, 1.3, 0.9), wrong: [0.6, 2.6, "Die Unterarme kippen nach innen."], beside: 0, mark: () => [{ line: ["elbow", "hand"], extend: 6 }, { line: ["far elbow", "far hand"], extend: 6 }] },
      { dur: 4.6, d: [[0, 0], [0.5, 0], [1.7, 1]] },
      { dur: 4.2, d: [[0, 1], [0.6, 1], [2, 0]], mark: both("far foot", "foot") },
    ],
    outro: { dur: 6.4, d: reps(rep(0.2, 1, 0.3, 1.3), rep(3.1, 1, 0.3, 1.3)) },
  },
  "inverted-row": {
    title: "Inverted Row", lead: "Unter der Stange hängen, Körper gestreckt, Brust zur Stange ziehen.", view: invertedRow, scale: 0.92, dx: -6,
    intro: { dur: 3.8, d: reps(rep(0.4, 1, 0.6, 1.3)) },
    cues: [
      { dur: 5.8, e: mistake(0.3, 0.8, 1.4, 0.8), wrong: [0.5, 2.6, "Die Hüfte hängt durch."] },
      { dur: 4.6, d: reps(rep(0.4, 1, 1.1, 1.4)) },
      { dur: 4.4 },
      { dur: 4.6, err: "near", e: [[0, 0], [0.8, 0], [2, 1], [3.4, 1], [4.4, 0]] },
    ],
    outro: { dur: 6.8, d: reps(rep(0.2, 1, 0.7, 1.3), rep(3.4, 1, 0.7, 1.3)) },
  },
  "bird-dog": {
    title: "Bird Dog", lead: "Im Vierfüßlerstand Arm und Gegenbein strecken und kurz halten.", view: birdDog, scale: 0.92, dx: 8,
    intro: { dur: 4, d: reps(rep(0.4, 1.2, 0.7, 1.2)) },
    cues: [
      { dur: 6, e: mistake(0.3, 0.8, 1.4, 0.9), wrong: [0.5, 2.6, "Der Rücken hängt durch."] },
      { dur: 4.4, d: [[0, 0], [0.4, 0], [1.8, 1]] },
      { dur: 6, err: "high", e: mistake(0.3, 0.8, 1.3, 0.9), wrong: [0.5, 2.5, "Arm und Bein sind zu hoch."], mark: both("far hand", "ankle", { r: 11 }) },
      { dur: 4.6, d: [[0, 1], [0.3, 1], [1.5, 0]], mark: (j, { d }) => ["knee", "hand"].map((on) => ({ on, r: 11, o: 1 - d })) },
    ],
    outro: { dur: 7.4, d: [[0, 0], [0.2, 0], [1.4, -1], [2.2, -1], [3.4, 0], [3.6, 0], [4.8, 1], [5.6, 1], [6.8, 0]] },
  },
  "rkc-plank": {
    title: "RKC Plank", lead: "Unterarmstütz mit maximaler Spannung, kurz und hart.", view: hardPlank,
    intro: { dur: 3.4, d: [[0, 0], [0.6, 0], [1.5, 1]] },
    cues: [
      { dur: 4.4, mark: () => [{ on: "elbow", r: 11, push: 180 }] },
      { dur: 6, d: [[0, 1], [0.3, 1], [1.2, 0], [2.7, 0], [3.6, 1]], wrong: [0.6, 2.8, "Das Becken hängt ins Hohlkreuz."] },
      { dur: 4.2 },
    ],
    outro: { dur: 5.6, d: [[0, 1], [0.3, 1], [1.3, 0], [1.7, 0], [2.6, 1]] },
  },
};
