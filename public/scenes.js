// How each exercise moves, and what the figure shows for each technique point from focus.js. Played by the app (figure.js, player.js)
// and by the video files (scripts/build-videos.mjs). To check a motion: npm run videos -- --sheet sheet.png <name>
// Pose coordinates as in build-icons.mjs. d = progress of the movement (0 start, 1 end), e = size of the mistake shown
// (err names it if a pose knows several), w = walking phase. Tracks are [seconds, value] pairs; values ease between them.
import { G, airTime, pendulum, pushTime, smooth, speedFor } from "./physics.js";
import { at, band, bench, box, dumbbell, front, inFront, joint, kettlebell, leg, plate, rack, rackBack, rackFront, side, wall, word } from "./rig.js";

const mix = (a, b, k) => a + (b - a) * k;
const mixP = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
const plus = ([x, y], dx, dy) => [x + dx, y + dy];
/** Hand of a straight arm (62 long) at the given x: keeps a load on its vertical path. */
const hang = (shoulder, x, long = 62) => [x, shoulder[1] + Math.sqrt(long ** 2 - (x - shoulder[0]) ** 2)];
const angleOf = (a, b) => (Math.atan2(a[1] - b[1], b[0] - a[0]) * 180) / Math.PI;
const straight = (hand) => ({ hand, bend: "none" });
/** Between two poses given as data: numbers are mixed, anything else is taken from the first. */
const blend = (a, b, k) => (typeof a === "number" ? mix(a, b, k) : Array.isArray(a) ? a.map((x, i) => blend(x, b[i], k))
  : a && typeof a === "object" ? Object.fromEntries(Object.keys(a).map((key) => [key, blend(a[key], b[key], k)])) : a);
/** Smooth curve from b to c that knows their neighbours a and d: passes without a jolt, turns where they turn, never overshoots. */
const flow = (a, b, c, d, k) => {
  if (typeof b !== "number") return Array.isArray(b) ? b.map((x, i) => flow(a[i], x, c[i], d[i], k)) : b && typeof b === "object" ? Object.fromEntries(Object.keys(b).map((key) => [key, flow(a[key], b[key], c[key], d[key], k)])) : b;
  const slope = (p, q) => (p * q <= 0 ? 0 : (2 * p * q) / (p + q)), m = slope(b - a, c - b), n = slope(c - b, d - c);
  return b + k * (m + k * (3 * (c - b) - 2 * m - n + k * (m + n - 2 * (c - b))));
};
/** Pose number d of a list; 1.5 = halfway between the second and the third. */
const keyed = (list, d) => { const i = Math.max(0, Math.min(list.length - 2, Math.floor(d))), pose = (k) => list[Math.max(0, Math.min(list.length - 1, k))]; return flow(pose(i - 1), pose(i), pose(i + 1), pose(i + 2), d - i); };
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
  const ankle = [118, 198], knee = at(ankle, mix(86, 64, d), 44), hip = at(knee, mix(97, 201, d) + 7 * e, 46), torso = mix(87, 70, d) - 17 * e; // bottom: hip below the knee
  const shoulder = at(hip, torso, 60), grip = plus(shoulder, 27, mix(5, 1, d)), head = mix(88, 76, d) - 32 * e;
  return side({ hip, torso, head, curve: 32 * e, farLeg: { ankle: [126, 198], knee: plus(knee, 8, 0) }, nearLeg: { ankle, knee },
    farArm: { hand: plus(grip, 1, 5) }, nearArm: { hand: plus(grip, -4, 7) }, between: kettlebell(grip) });
};
const gobletFront = ({ e }) => {
  const w = mix(33, 15, e), y = mix(157, 160, e), arms = [-1, 1].map((s) => `M${120 + s * 17} 115L${120 + s * 29} 141L${120 + s * 9} 132`).join("");
  return front({ neck: [120, 110], hip: [120, 169], leftArm: { hand: [113, 131], elbow: [93, 140] }, rightArm: { hand: [127, 131], elbow: [147, 140] },
    leftLeg: { ankle: [94, 198], knee: [120 - w, y], front: 1 }, rightLeg: { ankle: [146, 198], knee: [120 + w, y], front: 1 } })
    + kettlebell([120, 125]) // the arms again, in front of the kettlebell
    + `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${arms}" stroke="var(--f-ground)" stroke-width="17"/><path d="${arms}" stroke="var(--f-ink)" stroke-width="12"/></g>`;
};
/** The dumbbells travel in a vertical line over the middle of the feet. err "far": they drift away from the legs. */
const rdl = (barbell, beside = "") => ({ d, e, err }) => {
  const hip = mixP([120, 110], [90, 120], d), torso = mix(88, 18, d), round = err === "far" ? 0 : e, away = err === "far" ? e : 0;
  const shoulder = at(hip, torso, 60), hand = hang(shoulder, mix(132, 136, d) + 31 * away), load = plus(hand, 1, 5);
  return side({ hip, torso, head: torso - 38 * round, curve: 34 * round, bar: away ? undefined : load, farLeg: { ankle: [130, 198] }, nearLeg: { ankle: [124, 198] },
    farArm: barbell ? undefined : straight(plus(hand, 5, 0)), nearArm: straight(hand) }) + beside + (barbell ? plate(plus(hand, 0, 2)) : dumbbell(load));
};
const splitSquat = ({ d }) => {
  const hip = mixP([110, 114], [98, 148], d), torso = mix(80, 66, d), hand = plus(at(hip, torso, 60), -1, 63.5);
  return bench(16, 72, 160) + side({ hip, torso, farLeg: { ankle: [70, 153], bend: "d", foot: 200 }, nearLeg: { ankle: [140, 198] },
    farArm: straight(plus(hand, 9, -2)), nearArm: straight(hand) }) + dumbbell(plus(hand, 0, 4));
};
const weightEnd = ([x, y]) => `<rect class="load" x="${x - 9}" y="${y - 7}" width="18" height="18" rx="4"/>`; // dumbbell seen from its end
/** From the front, low: the thigh of the rear leg points down, its shin is hidden behind it. */
const lungeFront = ({ e }) => `<path d="M111 146V186" fill="none" stroke="var(--f-far)" stroke-width="17" stroke-linecap="round"/>`
  + front({ neck: [120, 85], hip: [120, 146], leftArm: { hand: [92, 150], bend: "l" }, rightArm: { hand: [148, 150], bend: "r" }, rightLeg: { ankle: [131, 198], knee: [mix(133, 117, e), 155], front: 1 } })
  + weightEnd([92, 152]) + weightEnd([148, 152]);
const splitFront = (p) => bench(82, 158, 160) + lungeFront(p);
const row = ({ d, e }) => {
  const hip = [92, 114], shoulder = at(hip, 10, 60), elbow = at(shoulder, mix(268, 157, d), 33), hand = plus(elbow, mix(-1, 3, d), 31);
  return bench(38, 184, 168) + side({ hip, torso: 10, head: 10 - 34 * e, curve: 36 * e, farLeg: { ankle: [56, 161], knee: [99, 160], foot: 200 },
    nearLeg: { ankle: [88, 198] }, farArm: straight([156, 163]), nearArm: { hand, elbow } }) + dumbbell(plus(hand, 0, 4));
};
/** On the ball of the foot, at the edge of a step (with a dumbbell) or on the floor. */
const calfRaise = (step) => ({ d, e }) => {
  const foot = onToes([116, step ? 183 : 202], mix(step ? 16 : 0, -48, d)), x = mix(105, 108, d);
  const hip = [x, foot.ankle[1] - Math.sqrt(89.8 ** 2 - (x - foot.ankle[0]) ** 2) + 13 * e], hand = plus(hip, -4, 3);
  return `<path class="wall" d="M176 4V206"/>` + (step ? box(108, 158, 188) : "")
    + side({ hip, torso: 90, farArm: { hand: [168, step ? 42 : 56], bend: "d" }, farLeg: { ankle: plus(hip, -38, 72), bend: "r", foot: -50 }, nearLeg: foot, nearArm: straight(hand) }) + (step ? dumbbell(plus(hand, 0, 3)) : "");
};
/** raised: feet on a bench. */
const pushUp = (raised) => ({ d, e }) => {
  const ankle = raised ? [31, 149.2] : [21.5, 185.6], slope = raised ? mix(3, -10, d) : mix(18, 2, d), hip = at(ankle, slope - 9 * e, 89), torso = slope + 13 * e, x = raised ? 186 : 168;
  return (raised ? bench(12, 66, 162) : "") + side({ hip, torso, head: raised ? torso + 4 : undefined, nearLeg: { ankle, bend: "none", foot: raised ? -75 : -72, toes: 1 }, farArm: { hand: [x + 6, 201], bend: "l" }, nearArm: { hand: [x, 201], bend: "l" } });
};
/** From above, chest low: hands stay, the elbows open. open: angle between upper arm and body when it is right. */
const pushUpAbove = (open = 45) => ({ e }) => {
  const a = (mix(open, 88, e) * Math.PI) / 180, elbow = (s) => [120 + s * (17 + 33 * Math.sin(a)), 50 + 33 * Math.cos(a)];
  return front({ neck: [120, 46], hip: [120, 108], leftArm: { hand: [82, 49], elbow: elbow(-1) }, rightArm: { hand: [158, 49], elbow: elbow(1) },
    leftLeg: { ankle: [112, 197], bend: "none", above: 6 }, rightLeg: { ankle: [128, 197], bend: "none", above: 6 } });
};
/** d > 0: far arm and near leg; d < 0: the other side. kb: both arms hold a kettlebell instead; err "arms": it drifts towards the head. */
const deadBug = (kb) => ({ d, e: size, err }) => {
  const e = err === "arms" ? 0 : size, drift = err === "arms" ? 34 * size : 0;
  const hip = [122, 194], shoulder = [62, 194], [a, b] = [d, -d].map((k) => (k > 0 ? k * k * (2 - k) : 0)); // one side comes to rest before the other starts
  const legAt = (k, dx) => { const knee = at(hip, mix(82, 5, k), 46); return { knee: plus(knee, dx * (1 - k), 0), ankle: plus(at(knee, mix(4, 3, k), 43), dx * (1 - k), 0), foot: 80 }; };
  const near = kb ? at(shoulder, 86 + drift, 63) : at(shoulder, mix(87, 166, b), 63), far = kb ? at(shoulder, 79 + drift, 63) : at(shoulder, mix(79, 163, a), 63);
  return side({ hip, torso: 180, curve: 34 * e, farArm: straight(far), farLeg: legAt(b, 4), nearLeg: legAt(a, 0), nearArm: straight(near) }) + (kb ? kettlebell(plus(near, 2, -1), 90) : "");
};
const sidePlank = ({ d }) => {
  const ankle = [18.8, 198.5], elbow = [164, 199], hip = at(ankle, mix(3.5, 13, d), 89), shoulder = joint(hip, elbow, 60, 33.5, "u");
  return side({ hip, torso: angleOf(hip, shoulder), farArm: { elbow, toViewer: true }, nearLeg: { ankle, bend: "none", toViewer: true }, nearArm: straight(plus(shoulder, 2, -63.5)) });
};
/** Ankle of a walking leg relative to the hip: on the ground for 60 % of the cycle, then swinging forward. */
function stride(w) {
  const p = ((w % 1) + 1) % 1, curve = (k, from, m, to, n) => from + k * (m + k * (3 * (to - from) - 2 * m - n + k * (m + n - 2 * (to - from)))); // m, n: speed at both ends
  if (p < 0.6) { const k = p / 0.6, lift = Math.max(0, (k - 0.7) / 0.3) ** 2; return { x: mix(25, -25, k), y: 198 - 5 * lift, foot: 8 * (1 - smooth(k * 5)) - 27 * lift }; }
  const k = (p - 0.6) / 0.4; // the swinging foot leaves and meets the ground at the speed of the ground
  return { x: curve(k, -25, -33, 25, -33), y: 198 - curve(k, 5, 22, 0, -6) - 96 * (k * (1 - k)) ** 2, foot: curve(k, -27, -60, 8, 0) };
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
    leftLeg: { ankle: [109, 198], bend: "none", front: 1 }, rightLeg: { ankle: [131, 198], bend: "none", front: 1 } }) + kettlebell(plus(hand, 0, -1));
};
/** Deadlift, d = 1 at the floor, the weight stands at mid-foot: "kb", "bar", "one" for a kettlebell beside the feet, in one hand, or "two" for one on each side.
 *  err "lean": leaning back at the top; "far": the weight drifts away from the legs. */
const lift = (what) => ({ d, e, err }) => {
  const one = what === "one", two = what === "two", lean = err === "lean" ? e : 0, far = err === "far" ? 24 * e : 0, round = err ? 0 : e;
  const hip = plus(mixP([120, 108.4], [82, 140], d), 5 * lean, 0), torso = mix(88, 30, d + 0.12 * Math.sin(Math.PI * d)) + 17 * lean, // the legs lift the weight off the floor, then the back straightens
    shoulder = at(hip, torso, 60);
  const hand = hang(shoulder, mix(132, 134, d) - 5 * lean + far, 63), bell = kettlebell(hand);
  return (two ? `<g class="beyond">${kettlebell(plus(hand, 9, -2))}</g>` : "") + side({ hip, torso, head: torso - 34 * round, curve: 36 * round, bar: far ? undefined : hand, farLeg: { ankle: [128, 198] }, nearLeg: { ankle: [122, 198] },
    farArm: straight(one ? plus(shoulder, 12, 58) : plus(hand, two ? 9 : 2, two ? -2 : 0)), nearArm: straight(hand), between: what === "kb" ? bell : "" }) + (one || two ? bell : what === "bar" ? plate(plus(hand, 0, 6)) : "");
};

// ---------- poses: Einheit B ----------
const stepUp = ({ d }) => {
  const hip = [mix(106, 143, Math.min(1, d * 1.15)), mix(112, 62.4, d)], torso = mix(80, 89, d), hand = plus(at(hip, torso, 60), -3, 63.5), q = (a, b, c) => (1 - d) ** 2 * a + 2 * d * (1 - d) * b + d * d * c;
  return box(124, 194, 160) + side({ hip, torso, farLeg: { ankle: [q(88, 90, 138), q(197, 126, 152)], foot: -18 - 42 * Math.sin(Math.PI * Math.min(1, d * 1.1)) * (d < 0.91 ? 1 : 0) + 18 * d }, nearLeg: { ankle: [146, 152] },
    farArm: straight(plus(hand, 9, -1)), nearArm: straight(hand) }) + dumbbell(plus(hand, 0, 4));
};
/** From the front: the rear leg still stands behind the box. */
const stepFront = ({ e }) => leg("far", [111, 116], { ankle: [109, 197], bend: "none", flip: true }, "far ") + box(74, 166, 160)
  + front({ neck: [120, 55], hip: [120, 116], leftArm: { hand: [92, 120], bend: "l" }, rightArm: { hand: [148, 120], bend: "r" }, rightLeg: { ankle: [132, 152], knee: [mix(134, 118, e), 112], front: 1 } })
  + weightEnd([92, 122]) + weightEnd([148, 122]);
/** The shoulders stay on the bench, the hip swings up. err "feet": too far from the bench; "arch": the lower back lifts instead. */
const hipThrust = ({ d, e, err }) => {
  const shoulder = [68, 140], arch = err === "arch" ? e : 0, feet = err === "feet" ? 24 * e : 0, a = mix(-37, -7.5, d) + 9 * arch;
  const hip = at(shoulder, a, 60), bar = plus(hip, 0, -26);
  return wall(2, 90) + bench(14, 82, 152) + side({ hip, torso: 180 + a, head: mix(136, 160, d) + 12 * arch, curve: 24 * arch, farLeg: { ankle: [176 + feet, 198], bend: "u" }, nearLeg: { ankle: [170 + feet, 198], bend: "u" },
    nearArm: { hand: plus(bar, -2, 3), bend: "d", inside: true }, disc: plate(bar, 25) });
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
  return front({ neck: [120, 47], hip: [120, 109], leftArm: l, rightArm: r, leftLeg: { ankle: [109, 198], bend: "none", front: 1 }, rightLeg: { ankle: [131, 198], bend: "none", front: 1 } })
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
  return `<path class="wall" d="M236 60V206M150 90H236"/>` + side({ face: -1, hip, torso, nearLeg: { ankle, bend: "none", foot: 105 }, nearArm: { hand, elbow: joint(shoulder, hand, 33, 31, "l") } })
    + `<circle class="load" cx="150" cy="90" r="7"/>`;
};
/** d > 0: far arm and near leg; d < 0: the other side. err "high": lifted above the trunk. */
const birdDog = ({ d, e, err }) => {
  const hip = [90, 153], shoulder = at(hip, 11.5, 60), a = Math.max(0, d), b = Math.max(0, -d), high = err === "high" ? 22 * e : 0, sag = err === "high" ? 0 : e;
  const legAt = (k, dx) => { const knee = at(hip, mix(268, 173, k) - high * k, 46); return { knee: plus(knee, dx * (1 - k), 0), ankle: plus(at(knee, mix(180, 173, k) - high * k, 43), dx * (1 - k), 0), foot: mix(-160, -90, k) }; };
  const armAt = (k, x) => straight(at(shoulder, mix(x, 368, k) + high * k, mix(60, 63, k)));
  return side({ hip, torso: 11.5, head: 4 - 6 * sag + high * 0.6, curve: -30 * sag, farLeg: legAt(b, 6), nearLeg: legAt(a, 0), farArm: armAt(a, 274), nearArm: armAt(b, 270) });
};
/** Elbows slightly in front of the shoulders; d = 0: hips hanging. */
const hardPlank = ({ d }) => {
  const ankle = [16.8, 189.3], elbow = [175, 198], hip = at(ankle, mix(2.5, 9, d), 89), shoulder = joint(hip, elbow, 60, 33.8, "u");
  return side({ hip, torso: angleOf(hip, shoulder), nearLeg: { ankle, bend: "none", foot: -75, toes: 1 }, nearArm: { elbow, hand: [206, 201] } });
};

// ---------- poses: Einheit C ----------
/** Lying on the bench. err "feet": pushing the hips off the bench. */
const benchPress = ({ d, e }) => {
  const shoulder = [62, 144], hip = [122, 144 - 13 * e], elbow = at(shoulder, mix(88, -18, d), mix(33, 26, d)), hand = at(elbow, 91, 31);
  const armAt = (dx) => ({ elbow: plus(elbow, dx, 0), hand: plus(hand, dx, 0) });
  return bench(22, 144, 156) + side({ hip, torso: angleOf(hip, shoulder), head: 180, curve: 14 * e, farLeg: { ankle: [168, 198], bend: "u" }, nearLeg: { ankle: [160, 198], bend: "u" }, farArm: armAt(7), nearArm: armAt(0) })
    + dumbbell(plus(hand, 0, -3));
};
/** From above, dumbbells low: the elbows open. */
const benchAbove = ({ e }) => {
  const a = (mix(55, 90, e) * Math.PI) / 180, elbow = (s) => [120 + s * (17 + 30 * Math.sin(a)), 66 + 30 * Math.cos(a)], l = elbow(-1), r = elbow(1);
  return box(96, 144, 22, 146) + front({ neck: [120, 62], hip: [120, 124], leftArm: { hand: plus(l, 1, -5), elbow: l }, rightArm: { hand: plus(r, -1, -5), elbow: r },
    leftLeg: { ankle: [84, 176], knee: [88, 142], foot: -80, flip: false }, rightLeg: { ankle: [156, 176], knee: [152, 142], foot: -80 } }) + dumbbell(plus(l, 1, -6)) + dumbbell(plus(r, -1, -6));
};
/** 0 sitting with the dumbbells on the thighs, 1 on the way down, 2 lying with them at the chest, 3 arms long. */
const benchStart = ({ d }) => {
  const p = keyed([
    { torso: 86, head: 86, elbow: [115, 113], hand: [143, 125] }, { torso: 135, head: 130, elbow: [92, 128], hand: [114, 108] },
    { torso: 180, head: 180, elbow: [86, 151], hand: [86, 120] }, { torso: 180, head: 180, elbow: [63, 111], hand: [62, 80] }], d);
  return bench(22, 144, 156) + side({ hip: [122, 144], torso: p.torso, head: p.head, farLeg: { ankle: [168, 198], bend: "u" }, nearLeg: { ankle: [160, 198], bend: "u" }, farArm: { elbow: plus(p.elbow, 7, 0), hand: plus(p.hand, 7, 0) }, nearArm: { elbow: p.elbow, hand: p.hand } })
    + dumbbell(plus(p.hand, 0, -3));
};
/** Standing leg grey, free leg dark. err "round": the back gives way and the free leg stays low. */
const singleHinge = (loaded) => ({ d, e }) => {
  const hip = mixP([114, 109], [94, 117], d), torso = mix(88, 6, d) - 10 * e, shoulder = at(hip, torso, 60), hand = hang(shoulder, mix(118.5, loaded ? 144 : 154, d), 63), a = mix(263, 177, d) + 32 * e;
  return side({ hip, torso, head: torso - 34 * e, curve: 34 * e, farLeg: { ankle: [118, 198], work: true }, farArm: straight(plus(hand, -7, -1)), nearLeg: { ankle: at(hip, a, 88), bend: "none", foot: mix(0, -90, d) }, nearArm: straight(hand) })
    + (loaded ? dumbbell(plus(hand, 0, 4)) : "");
};
/** From behind, bent forward: the pelvis is what you see, the free foot points at you, the dumbbell is on its side. err: the free side opens. */
const hingeBehind = (loaded) => ({ e }) => {
  const turn = 24 * e, stand = [108, 118], free = at(stand, turn, 27);
  const arms = [-1, 1].map((s) => [120 + s * 25, 176]);
  return arms.map(([x]) => `<path d="M${x} 126V174" fill="none" stroke="var(--f-far)" stroke-width="12" stroke-linecap="round"/>`).join("") + `<circle cx="120" cy="100" r="13" class="far"/>` + leg("ink", stand, { ankle: [110, 198], bend: "none", flip: true }, "far ")
    + `<path d="M${stand}L${free}" stroke="var(--f-ground)" stroke-width="37" stroke-linecap="round"/><path d="M${stand}L${free}" stroke="var(--f-ink)" stroke-width="31" stroke-linecap="round"/>`
    + `<g transform="translate(${free[0]} ${free[1]}) rotate(${-turn * 2.6})"><rect x="-10" y="-9" width="20" height="38" rx="10" fill="var(--f-far)" stroke="var(--f-ground)" stroke-width="4"/></g>`
    + (loaded ? weightEnd(arms[1]) : "");
};
const pelvisLine = (j, { e }) => { const a = [108, 90], b = at(a, 24 * e, 27); return [{ line: [at(a, 24 * e, -14), at(b, 24 * e, 14)] }]; };
/** Rear knee on the floor, one arm. err: leaning away from the dumbbell. */
const kneelPress = ({ d, e }) => {
  const hip = [106, 153], torso = 90 + 15 * e, shoulder = at(hip, torso, 60), elbow = at(shoulder, mix(-52, 79, d), 33), hand = at(elbow, mix(92, 86, d), 31);
  return side({ hip, torso, bow: 12 * e, head: 90 + 6 * e, headOverArm: true, nearLeg: { ankle: [60, 199], knee: [103, 198], foot: 200 }, farLeg: { ankle: [150, 198], bend: "u" }, farArm: { hand: [142 - 14 * e, 146], bend: "d" }, nearArm: { elbow, hand } })
    + dumbbell(plus(hand, 0, -4));
};
/** Knees and arms fixed in length, the wheel rolls. e: the back sags. err "wall": with the wall that stops the wheel. */
const rollout = ({ d, e, err }) => {
  const knee = [70, 199], hip = at(knee, mix(84, 47, d), 46), torso = mix(24, 9, d), shoulder = at(hip, torso, 60), hand = [shoulder[0] + Math.sqrt(62 ** 2 - (183 - shoulder[1]) ** 2), 183], wheel = [hand[0] + 1, 188];
  const legAt = (dx) => ({ knee: plus(knee, dx, 0), ankle: [knee[0] - 44 + dx, 199], foot: 200 });
  return (err === "wall" ? wall(242, 90) : "") + `<circle class="plate" cx="${wheel[0]}" cy="${wheel[1]}" r="17"/><circle class="load" cx="${wheel[0]}" cy="${wheel[1]}" r="5"/>`
    + side({ hip, torso, head: mix(8, 0, d) - 8 * e, curve: 7 - 41 * e, farLeg: legAt(6), nearLeg: legAt(0), farArm: straight(plus(hand, 2, -1)), nearArm: straight(hand) });
};
/** Upper leg on the bench, the lower one hangs free below it, d = 0: hips low. e = 1: only the foot on the bench instead of knee and shin. */
const copenhagen = ({ d, e }) => {
  const ankle = [32, 146.8], elbow = [180, 199], hip = at(ankle, mix(-15, -7, d), 89), shoulder = joint(hip, elbow, 60, 34, "u"), dx = -36 * e;
  return bench(10 + dx, 78 + dx, 156) + side({ hip, torso: angleOf(hip, shoulder), head: 2, farLeg: { ankle: at(hip, mix(196, 204, d), 89), bend: "none", toViewer: true }, nearLeg: { ankle, bend: "none", toViewer: true },
    farArm: { elbow, toViewer: true }, nearArm: { hand: plus(hip, 14, -7), bend: "u" } });
};

// ---------- poses: Phase 2 and 3 ----------
/** On the balls of the feet, d = 0 on the ground, 1 in the air. err "knee": landing in a deep bend; "heel": landing on the whole foot. */
/** Height of a hop, seconds on the floor (longer with a mistake) and angle of the sole at the lowest point. */
const HOP = { high: 17, floor: { good: 0.18, heel: 0.3, knee: 0.45 }, sole: { good: -20, heel: -2, knee: -20 } };
/**
 * One hop is 4 steps of d, each at an even speed: 0 lowest point, 1 take-off, 2 highest point, 3 touching down, 4 = 0. The legs are a spring:
 * the longer they stay on the floor, the deeper they give. e: size of the mistake in err.
 */
const pogo = ({ d, e, err = "good" }) => {
  const phase = ((d % 4) + 4) % 4, i = Math.floor(phase), x = phase - i, near0 = (i === 0 ? x : i === 3 ? 1 - x : 1), air = i === 1 ? x : i === 2 ? 1 - x : 0; // from the lowest to the highest point
  const time = mix(HOP.floor.good, HOP.floor[err], e), give = ((speedFor(HOP.high) * time) / 4) * (1 - near0 ** 2), up = HOP.high * (1 - (1 - air) ** 2);
  const near = onToes([122, 202 - up], mix(-58, mix(HOP.sole.good, HOP.sole[err], e), 1 - near0 ** 2)), hip = [118, onToes([122, 202], -58).ankle[1] - 88 + give - up];
  const half = time / 2, swing = smooth((near0 * half + air * airTime(HOP.high)) / (half + airTime(HOP.high)));
  return side({ hip, torso: 90 - (err === "knee" ? 8 * e * (1 - smooth(near0)) : 0), farLeg: { ankle: plus(near.ankle, 6, 0), foot: near.foot }, nearLeg: near, farArm: { hand: plus(hip, 28, -22 - 5 * swing), bend: "d" }, nearArm: { hand: plus(hip, 20, -16 - 5 * swing), bend: "l" } });
};
const stand = rack();
/** In the squat stand; bar on the upper back, in a vertical line over mid-foot. */
const backSquat = ({ d, e }) => {
  const torso = mix(80, 53, d) - 8 * e, rad = (torso * Math.PI) / 180, x = 125 - (64.8 * Math.cos(rad) - 11.9 * Math.sin(rad)), hip = [x, mix(110.5, 161, d)], shoulder = at(hip, torso, 60);
  const bar = at(at(shoulder, torso, 4.8), torso + 90, 11.9), elbow = at(bar, 225, 31);
  return stand.behind
    + side({ hip, torso, head: mix(84, 66, d) - 26 * e, curve: 30 * e, bar, farLeg: { ankle: [124, 198] }, nearLeg: { ankle: [118, 198] }, nearArm: { hand: bar, elbow, forearm: true }, disc: plate(bar) }) + stand.front;
};
/** Taking the bar out of the cups: 0 under the bar, 1 lifted, 2–5 three small steps back and feet together. */
const walkOut = ({ d }) => {
  const [hip, near, far, low] = keyed([[63, 63, 63, 4], [63, 63, 63, 0], [53, 42, 63, 0], [32, 42, 21, 0], [11, 0, 21, 0], [0, 0, 0, 0]], d), step = d > 1 ? 6 * Math.sin(Math.PI * (d % 1)) : 0, k = Math.floor(d), torso = 80;
  const at0 = [125.4 + hip, 110.5 + low], shoulder = at(at0, torso, 60), bar = at(at(shoulder, torso, 4.8), torso + 90, 11.9), elbow = at(bar, 225, 31);
  return stand.behind + side({ hip: at0, torso, head: 84, farLeg: { ankle: [124 + far, 198 - (k === 2 || k === 4 ? step : 0)] }, nearLeg: { ankle: [118 + near, 198 - (k === 1 || k === 3 ? step : 0)] }, nearArm: { hand: bar, elbow, forearm: true }, disc: plate(bar) })
    + stand.front;
};
/** From the front or from behind, d = 1 at the bottom, where the bar almost reaches the safety arms. e: the knees fall in. */
const squatFacing = (rear) => ({ d, e }) => {
  const w = mix(mix(17, 33, d), 15, e), y = mix(mix(154, 157, d), 160, e), bar = mix(52, 102, d), disc = (x) => `<rect class="load" x="${x}" y="${bar - 30}" width="11" height="60" rx="4"/>`;
  const barbell = `<path d="M20 ${bar}H220" stroke="var(--f-ink)" stroke-width="5" stroke-linecap="round"/>` + disc(26) + disc(203);
  const lifter = front({ neck: [120, bar - 1], hip: [120, mix(110, 160, d)], leftArm: { hand: [76, bar], elbow: [85, bar + 22] }, rightArm: { hand: [164, bar], elbow: [155, bar + 22] },
      leftLeg: { ankle: [94, 198], knee: [120 - w, y], front: 1 }, rightLeg: { ankle: [146, 198], knee: [120 + w, y], front: 1 } });
  return rear ? rackBack.stands + lifter + rackBack.arms + barbell : barbell + lifter + rackFront;
};
const backSquatFront = squatFacing(false), backSquatBehind = squatFacing(true);
/** Taking the bar from the safety arms, set to hip height: d = 0 on the arms, 1 standing free. */
const unrack = ({ d }) => {
  const low = rack({ arm: 132 });
  return low.behind + rdl(true, low.front)({ d: 0.32 * (1 - d), e: 0 });
};
/** Box jump: hip at the bottom of the dip, at take-off, at the top, touching the box and landed. */
const BOX = { low: [40, 138], off: [62, 101], top: 70, touch: [118, 84], landed: [134, 108] };
/** 0 standing in front of the box, 1 dip, 2 take-off, 3 touching the box, 4 landed, 5 standing on the box, 6 one foot down, 7 = 0. From 1 to 4 d runs evenly (leap below). */
const boxJump = ({ d }) => {
  const phase = ((d % 7) + 7) % 7, i = Math.floor(phase), x = phase - i, s = smooth(x), foot = (ankle, f) => ({ ankle, foot: f }), up = airTime(BOX.off[1] - BOX.top), air = up + airTime(BOX.touch[1] - BOX.top);
  /** A foot stepping down from the box: back over the edge first, then down. */
  const down = (from, to, k) => [mix(from[0], to[0], k), mix(from[1], to[1], k ** 3) - 7 * Math.sin(Math.PI * k)];
  const stand = { hip: [54, 109.5], torso: 88, arm: -80, near: foot([50, 198], 0), far: foot([56, 198], 0) };
  let p;
  if (i === 0) p = { hip: mixP(stand.hip, BOX.low, x), torso: mix(88, 46, x), arm: mix(-80, -140, x), near: stand.near, far: stand.far };
  else if (i === 1) { // the legs push faster and faster, the heels leave the ground late
    const near = onToes([66, 202], mix(0, -45, smooth((x - 0.35) / 0.65)));
    p = { hip: mixP(BOX.low, BOX.off, x * x), torso: mix(46, 76, s), arm: mix(-140, 14, s), near, far: { ...near, ankle: plus(near.ankle, 6, 0) } };
  } else if (i === 2) { // in the air: the hip on its parabola, the feet are pulled up under it
    const t = x * air, hip = [mix(BOX.off[0], BOX.touch[0], x), BOX.top + (G * (t - up) ** 2) / 2], start = onToes([66, 202], -45), end = onToes([180, 150], -20), rel = (o, h) => plus(o.ankle, -h[0], -h[1]);
    const [dx, dy, f, torso, arm] = keyed([[...rel(start, BOX.off), -45, 76, 14], [8, 63, -30, 66, 36], [...rel(end, BOX.touch), -20, 62, 6]], 2 * x), near = plus(hip, dx, dy);
    p = { hip, torso, arm, near: foot(near, f), far: foot(plus(near, mix(6, 8, x), 0), f) };
  } else if (i === 3) { // hip and knees give way until the body stands still
    const near = onToes([180, 150], mix(-20, 0, smooth(x / 0.5)));
    p = { hip: mixP(BOX.touch, BOX.landed, 1 - (1 - x) ** 2), torso: mix(62, 58, s), arm: mix(6, -14, s), near, far: { ...near, ankle: plus(near.ankle, 8, 0) } };
  } else {
    const top = { near: foot([164, 146], 0), far: foot([171, 146], 0) };
    p = i === 4 ? { hip: mixP(BOX.landed, [166, 57.5], x), torso: mix(58, 88, x), arm: mix(-14, -80, x), near: top.near, far: foot([mix(172, 171, x), 146], 0) }
      : i === 5 ? { hip: mixP([166, 57.5], [122, 111], x), torso: mix(88, 72, x), arm: mix(-80, -74, x), near: foot(down([164, 146], [96, 196], x), mix(0, -14, x)), far: foot([mix(171, 160, x), 146], 0) }
        : { hip: mixP([122, 111], stand.hip, x), torso: mix(72, 88, x), arm: mix(-74, -80, x), near: foot([mix(96, 50, x), mix(196, 198, x) - 7 * Math.sin(Math.PI * x)], mix(-14, 0, x)), far: foot(down([160, 146], [56, 198], x), 0) };
  }
  const shoulder = at(p.hip, p.torso, 60);
  return box(128, 212, 154) + side({ hip: p.hip, torso: p.torso, farLeg: p.far, nearLeg: p.near, farArm: straight(at(shoulder, p.arm + 5, 62)), nearArm: straight(at(shoulder, p.arm, 62)) });
};
/** From the bottom of the dip (second s, phase d) onto the box. */
const leap = (s, d) => {
  const high = BOX.off[1] - BOX.top, fall = BOX.touch[1] - BOX.top, push = pushTime(high, BOX.low[1] - BOX.off[1]), air = airTime(high) + airTime(fall), land = pushTime(fall, BOX.landed[1] - BOX.touch[1]);
  return [[s, d], [s + push, d + 1, "even"], [s + push + air, d + 2, "even"], [s + push + air + land, d + 3, "even"]];
};
/** From the front, landing on the box. */
const boxFront = ({ e }) => {
  const w = mix(23, 11, e);
  return box(60, 180, 154) + front({ neck: [120, 53], hip: [120, 110], leftArm: { hand: [76, 88], bend: "l" }, rightArm: { hand: [164, 88], bend: "r" },
    leftLeg: { ankle: [101, 146], knee: [120 - w, 114], front: 1 }, rightLeg: { ankle: [139, 146], knee: [120 + w, 114], front: 1 } });
};
/** Body of the swing, hinged (0) to upright (1). */
const hinging = (h) => { const hip = mixP([78, 123], [96, 110], h), torso = mix(24, 92, h); return { hip, torso, shoulder: at(hip, torso, 60) }; };
export const swing = pendulum((h) => hinging(h).shoulder, { from: -141, length: 76, period: 1.3705, up: 0.4, hinge: 0.907, down: 0.4773 });
/** d counts the swings; a whole number is the lowest point. The hips drive, the arms and the bell follow (physics.js). err "squat": knees instead of hips; "low": the bell hangs down low. */
const swinging = ({ d, e, err }) => {
  const { h, arm } = swing.at(d), low = 1 - h, squat = err === "squat" ? e * low : 0, drop = err === "low" ? e * low : 0, round = err ? 0 : e * low, body = hinging(h);
  const hip = plus(body.hip, 10 * squat, 32 * squat), torso = body.torso + 34 * squat, shoulder = at(hip, torso, 60), a = arm + 38 * drop + 20 * squat, hand = at(shoulder, a, 63);
  return side({ hip, torso, head: torso - 34 * round, curve: 34 * round, farLeg: { ankle: [106, 198] }, nearLeg: { ankle: [98, 198] }, farArm: straight(plus(hand, 2, -1)), nearArm: straight(hand), between: kettlebell(hand, a - 6 * low) });
};
/** n swings from second s on, starting at swing `from`. */
const swings = (n, s, from) => [[0, from], [s, from], [s + n * swing.period, from + n, "even"]];
/** Setting the kettlebell down in front of the feet with both hands. */
const setDown = ({ d }) => {
  const hip = mixP([120, 108.4], [84, 141], d), torso = mix(88, 28, d), shoulder = at(hip, torso, 60), hand = hang(shoulder, mix(132, 152, d));
  return side({ hip, torso, farLeg: { ankle: [128, 198] }, nearLeg: { ankle: [122, 198] }, farArm: straight(plus(hand, 2, 0)), nearArm: straight(hand), between: kettlebell(hand) });
};
const BAR = -16; // height of the pull-up bar above the canvas; the scenes are scaled down
const pullBar = `<path class="wall" d="M44 ${BAR - 2}H196"/>`;
const hanging = (d, legs) => {
  const y = mix(BAR + 53, BAR + 13, d), hip = [120, y + 60];
  return front({ neck: [120, y], hip, leftArm: { hand: [78, BAR], bend: "d" }, rightArm: { hand: [162, BAR], bend: "d" }, ...legs(hip) });
};
const longLegs = (hip) => ({ leftLeg: { ankle: plus(hip, -9, 89.5), bend: "none", foot: -60 }, rightLeg: { ankle: plus(hip, 9, 89.5), bend: "none", foot: -60 } });
const pullUp = ({ d }) => pullBar + hanging(d, longLegs);
/** Phases of 2: from the top (0) down to long arms (1), then up again with a foot on the box (2). */
const negative = ({ d }) => {
  const p = ((d % 2) + 2) % 2, k = p - 1, top = BAR + 13 + 150 + 7, onBox = smooth(k * 5) * smooth((1 - k) * 5); // the feet leave the box again at the top
  const legs = (hip) => { const l = longLegs(hip), root = plus(hip, 9, 0), ankle = mixP(l.rightLeg.ankle, [138, top - 8], onBox); return k <= 0 ? l : { ...l, rightLeg: { ankle, knee: mixP(mixP(root, ankle, 46 / 90), joint(root, ankle, 46, 44, "r"), onBox), foot: mix(-60, 0, onBox), front: onBox } }; };
  return pullBar + box(76, 164, top) + hanging(p <= 1 ? 1 - p : Math.max(0, (k - 0.2) / 0.8), legs);
};

// ---------- poses: Einheit C zuhause ----------
/** The hip stays on a circle around the feet. err: hips low, no upside-down V. arch: hollow back. */
const pike = ({ d, e, err }) => {
  const flat = err === "arch" ? 0 : e, arch = err === "arch" ? e : 0, hip = at([62, 188], mix(68, 51.5, d) - 30 * flat, 89.8), torso = mix(-46, -50, d) + 32 * flat;
  return side({ hip, torso, head: mix(-58, -46, d) + 34 * flat, curve: -26 * arch, farLeg: { ankle: [70, 188], foot: -60, toes: 1 }, nearLeg: { ankle: [62, 188], bend: "none", foot: -60, toes: 1 }, headOverArm: true, farArm: { hand: [180, 196], bend: "l" }, nearArm: { hand: [173, 201], bend: "l" } });
};
/** Face down. err "head": looking up; "arch": lifting with the lower back. */
const prone = ({ d, e, err }) => {
  const look = err === "head" ? e : 0, arch = err === "arch" ? e : 0, torso = mix(4, 12, d) + 12 * arch, shoulder = at([102, 195], torso, 60), a = mix(-9, 32, d) + 8 * arch;
  return side({ hip: [102, 195], torso, head: mix(0, 8, d) + 40 * look + 10 * arch, curve: -16 * arch, farLeg: { ankle: [16, 199], bend: "none", foot: 200 }, nearLeg: { ankle: [14, 199], bend: "none", foot: 200 },
    headOverArm: true, farArm: straight(at(shoulder, a - mix(2, 10, d), 62)), nearArm: straight(at(shoulder, a, 63)) });
};
/** From above: 0 = Y, 1 = T, 2 = W. */
const letters = ({ d }) => {
  const p = keyed([{ upper: 52, fore: 52 }, { upper: 0, fore: 0 }, { upper: -38, fore: 68 }], d);
  const arm = (s) => { const elbow = at([120 + s * 17, 56], s > 0 ? p.upper : 180 - p.upper, 33); return { elbow, hand: at(elbow, s > 0 ? p.fore : 180 - p.fore, 31) }; };
  const show = (i) => Math.max(0, 1 - 2.5 * Math.abs(d - i));
  return front({ neck: [120, 52], hip: [120, 112], leftArm: arm(-1), rightArm: arm(1), leftLeg: { ankle: [106, 200], bend: "none", above: 15 }, rightLeg: { ankle: [134, 200], bend: "none", above: 15 } })
    + ["Y", "T", "W"].map((s, i) => (show(i) > 0 ? `<g opacity="${show(i)}">${word([206, 176], s, 58)}</g>` : "")).join("");
};
/** Shoulders on the floor, d = 0: hips down. one: the other leg stays long in the air. */
const bridge = (one) => ({ d, e }) => {
  const shoulder = [63, 194], a = mix(1, 28, d) + 6 * e, hip = at(shoulder, a, 60);
  return side({ hip, torso: 180 + a, head: 180, curve: 26 * e, farLeg: { ankle: [one ? 160 : 168, 198], bend: "u", work: one }, nearLeg: one ? { ankle: at(hip, mix(40, 30, d), 89), bend: "none", foot: 90 } : { ankle: [160, 198], bend: "u" }, nearArm: straight([126, 201]) });
};
/** Flat on the floor (0) to shoulders and legs lifted (1). err: the lower back lifts. */
const hollow = ({ d, e }) => {
  const hip = [116, 195], torso = mix(180, 161, d), shoulder = at(hip, torso, 60), a = mix(182, 131, d), legs = mix(-1.5, 16, d) - 7 * e;
  return side({ hip, torso, head: mix(180, 152, d), curve: mix(0, -6, d) + 44 * e, farArm: straight(at(shoulder, a + 8, 62)), farLeg: { ankle: at(hip, legs + 3, 88), bend: "none", foot: 60 }, nearLeg: { ankle: at(hip, legs, 88), bend: "none", foot: 60 }, nearArm: straight(at(shoulder, a, 63)), headOverArm: true });
};
/** Push-up position; d > 0: the far arm lifts, d < 0: the near one. */
const plankReach = ({ d }) => {
  const hip = at([160, 142], 197, 60), shoulder = [160, 142], armAt = (k, x) => straight(at(shoulder, mix(x, 18, k), mix(59, 63, k)));
  return side({ hip, torso: 17, head: 6, nearLeg: { ankle: at(shoulder, 197, 149), bend: "none", foot: -72, toes: 1 }, farArm: armAt(Math.max(0, d), -80), nearArm: armAt(Math.max(0, -d), -86) });
};
/** From the front, looking along the body: one hand on the floor, the other arm reaches towards you, hips and feet behind. err: the hips turn open. */
const plankFront = ({ e }) => {
  const turn = 24 * e, tilt = 12 * e, hip = [120, 140], hips = [-1, 1].map((s) => at(hip, turn, s * 13)), feet = [[96, 198], [144, 198]];
  const legs = hips.map((h, i) => `<path d="M${h}L${feet[i]}" stroke="var(--f-far)" stroke-width="13" stroke-linecap="round"/><path d="M${feet[i]}v6" stroke="var(--f-far)" stroke-width="11" stroke-linecap="round"/>`).join("");
  const l = at([120, 122], tilt, -19), r = at([120, 122], tilt, 19);
  return legs + `<path d="M${hips[0]}L${hips[1]}" stroke="var(--f-far)" stroke-width="24" stroke-linecap="round"/><path d="M${l}L${r}" stroke="var(--f-ink)" stroke-width="25" stroke-linecap="round"/>`
    + `<path d="M${l}L100 200" stroke="var(--f-ground)" stroke-width="19" stroke-linecap="round"/><path d="M${l}L100 200" stroke="var(--f-ink)" stroke-width="13" stroke-linecap="round"/>`
    + `<circle cx="120" cy="108" r="15" class="ink halo"/><circle cx="${r[0] + 3}" cy="${r[1] - 3}" r="10" class="ink halo"/>`;
};
const plankHips = (j, { e }) => [{ line: [at([120, 140], 24 * e, -44), at([120, 140], 24 * e, 44)] }];

// ---------- poses: Aufwärmen & Cool-down ----------
/** 0 knees bent, arms long; 1 legs long; 2 leaning back; 3 handle at the body. Back the same way. err: the arms pull first; "round": round back. */
const rowing = ({ d, e, err }) => {
  const p = keyed([{ x: 100, torso: 68, y: 130 }, { x: 71.5, torso: 76, y: 130 }, { x: 71.5, torso: 104, y: 128 }, { x: 71.5, torso: 104, y: 122 }], d), round = err === "round" ? e : 0, early = err === "round" ? 0 : e;
  const hip = [p.x, 158], shoulder = at(hip, p.torso, 60), y = p.y - 6 * early, long = shoulder[0] + Math.sqrt(62 ** 2 - (y - shoulder[1]) ** 2);
  const hand = [mix(long, shoulder[0] + 38, Math.max(early, Math.min(1, Math.max(0, d - 2)))), y];
  return `<path class="wall" d="M22 184H222"/><path class="leg" d="M34 188V205M210 188V205"/>` + box(p.x - 20, p.x + 22, 170, 180) + `<circle class="gear" cx="208" cy="152" r="22"/><circle class="line" cx="208" cy="152" r="8"/><path class="move thin" stroke-dasharray="1 9" d="M${hand}L204 146"/>`
    + side({ hip, torso: p.torso, head: p.torso - 26 * round, curve: 8 * round, bow: -30 * round, farLeg: { ankle: [160, 168], bend: "u", foot: 55 }, nearLeg: { ankle: [154, 170], bend: "u", foot: 55 }, nearArm: { hand, bend: "d" } }) + `<path class="handle" d="M${hand[0] + 4} ${hand[1] - 9}V${hand[1] + 9}"/>`;
};
/** Front knee to the wall. err "heel": the heel lifts; "far": the foot a little further back. */
const kneeToWall = ({ d, e, err }) => {
  const back = err === "far" ? -9 * e : 0, foot = onToes([178 + back, 202], err === "heel" ? -24 * e * d : 0), hip = [mix(130, 142, d) + back, mix(157, 160, d)], torso = mix(88, 84, d);
  return wall(198) + side({ hip, torso, farLeg: { ankle: [64, 199], knee: [106, 196], foot: 200 }, nearLeg: { ...foot, bend: "r" }, farArm: { hand: [193, 80] }, nearArm: { hand: [192, 88], bend: "d" } });
};
/** From the front, sitting, hands behind. -1 knees to the left, 0 up, 1 to the right. */
const hipSwitch = ({ d, e }) => {
  const right = { neck: [109, 112], l: [130, 176], la: [78, 198], r: [170, 186], ra: [154, 200], f: 0 }, up = { neck: [116, 112], l: [92, 146], la: [74, 198], r: [140, 146], ra: [158, 198], f: 1 };
  const m = ([x, y]) => [232 - x, y], left = { neck: m(right.neck), l: m(right.r), la: m(right.ra), r: m(right.l), ra: m(right.la), f: 0 };
  const p = keyed([left, up, right], d + 1);
  return front({ neck: plus(p.neck, 0, 16 * e), hip: [116, 178], head: 90, armsBehind: true, leftArm: { hand: [58, 200], elbow: [70, 154 + 12 * e] }, rightArm: { hand: [174, 200], elbow: [162, 154 + 12 * e] }, leftLeg: { knee: p.l, ankle: p.la, flip: true, front: p.f }, rightLeg: { knee: p.r, ankle: p.ra, front: p.f } });
};
/** Deep lunge; the arm on the side of the front leg turns from the floor to the ceiling. err: the rear knee sinks. */
const lungeTurn = ({ d, e }) => {
  const hip = [100, 168], shoulder = at(hip, 30, 60), ankle = [16, 190];
  return side({ hip, torso: 30, head: mix(18, 44, d), farArm: straight([156, 200]), farLeg: { ankle, knee: plus([57, 179], 0, 14 * e), foot: -60, toes: 1 }, nearLeg: { ankle: [146, 198], bend: "u" }, nearArm: straight(at(shoulder, mix(-84, 88, d), 63)) });
};
/** On all fours; d = 1 round, -1 hollow. */
const catCow = ({ d }) => side({ hip: [84, 156], torso: 16, head: 6 - 46 * d, curve: 6 + 38 * d, farLeg: { ankle: [50, 199], knee: [90, 199], foot: 200 }, nearLeg: { ankle: [42, 199], knee: [82, 199], foot: 200 }, farArm: straight([152, 201]), nearArm: straight([144, 201]) });
/** One hand at the head, the elbow turns from the floor (0) to the ceiling (1). */
const thoracicTurn = ({ d }) => {
  const shoulder = at([84, 156], 16, 60), elbow = at(shoulder, mix(-78, 82, d), 33);
  return side({ hip: [84, 156], torso: 16, head: mix(-6, 22, d), farLeg: { ankle: [50, 199], knee: [90, 199], foot: 200 }, nearLeg: { ankle: [42, 199], knee: [82, 199], foot: 200 }, farArm: straight([148, 201]), nearArm: { elbow, hand: at(shoulder, mix(-14, 30, d), 22), turned: true } });
};
/** Half kneeling. err "arch": hollow back instead of an upright pelvis; "lean": the trunk tips forward. */
const hipFlexor = ({ d, e, err }) => {
  const arch = err === "lean" ? 0 : e, lean = err === "lean" ? e : 0, hip = [mix(106, 121, d), mix(153, 160, d)];
  return side({ hip, torso: 91 + 7 * arch - 27 * lean, bow: 30 * arch, farLeg: { ankle: [48, 199], knee: [91, 198], foot: 200 }, nearLeg: { ankle: [164, 198], bend: "u" }, nearArm: { hand: plus(hip, 3, -13), bend: "l" } });
};
/** Upper back over the roller, d = 1 stretched. err "low": roller under the lower back; "hip": the hips lift. */
const roller = ({ d, e, err }) => {
  const low = err === "low" ? e : 0, up = err === "hip" ? e : 0, hip = [136, 188 - 18 * up], shoulder = [mix(83, 79, d), mix(160, 170, d)], torso = angleOf(hip, shoulder), head = at(shoulder, mix(168, 206, d), 27);
  return `<circle class="plate" cx="${94 + 22 * low}" cy="190" r="14"/>` + side({ hip, torso, head: mix(168, 206, d), curve: mix(4, 12, d) + 10 * low, farLeg: { ankle: [190, 198], bend: "u" }, nearLeg: { ankle: [182, 198], bend: "u" }, nearArm: { hand: plus(head, -3, -11), elbow: plus(head, mix(18, 2, d), mix(-36, -38, d)) } });
};
/** Rear leg long, hip forward (1). err "heel": the heel lifts; "bent": the rear foot steps closer and its knee bends. */
const calfStretch = ({ d, e, err }) => {
  const heel = err === "heel" ? e : 0, bent = err === "bent" ? e : 0, hip = plus(mixP([90, 123], [99, 125], d), 2 * bent, -5 * bent), torso = mix(44, 53, d) - 2 * bent, near = onToes([62 + 31 * bent, 202 - 7 * Math.sin(Math.PI * bent)], -26 * heel);
  return wall(198) + side({ hip, torso, farLeg: { ankle: [138, 198] }, nearLeg: { ...near, bend: "r" }, farArm: { hand: [193, 82] }, nearArm: { hand: [192, 94], bend: "d" } });
};
const dome = (x, half, height) => `<path class="ink" d="M${x - half} 187A${half} ${height} 0 0 1 ${x + half} 187Z"/>`;
/** Feet on the wall, d = 1: belly full of air. err: the chest lifts instead. */
const breathing = ({ d, e }) => {
  const belly = Math.min(1, d / 0.7) * (1 - e), chest = d * e + 0.45 * Math.max(0, (d - 0.55) / 0.45) * (1 - e); // first the belly, then the ribs
  return wall(188) + side({ hip: [122, 194], torso: 180, farLeg: { knee: [130, 149], ankle: [180, 150], foot: 90 }, nearLeg: { knee: [124, 149], ankle: [174, 152], foot: 90 },
    between: dome(101, 22, 3 + 15 * belly) + dome(72, 18, 2 + 14 * chest), nearArm: { hand: [109, 181 - 12 * belly], elbow: [86, 199 - 3 * belly] } });
};
/** Kettlebell from the floor beside the chest (0) to above the shoulders (1), over the side, not over the face. */
const pickUp = ({ d }) => {
  const shoulder = [62, 194], hand = mixP([93, 173], at(shoulder, 84, 63), d), elbow = mixP([88, 199], at(shoulder, 84, 33), d);
  return side({ hip: [122, 194], torso: 180, farLeg: { ankle: [168, 198], bend: "u" }, nearLeg: { ankle: [160, 198], bend: "u" }, nearArm: { hand, elbow }, farArm: { hand: plus(hand, 5, 0), elbow: plus(elbow, 5, 0) } }) + kettlebell(plus(hand, 1, -1), mix(-84, 90, Math.min(1, d * 1.2)));
};

// ---------- poses: further exercises of the list ----------
/** Standing (0), one step back and down (1); the front foot stays. */
const reverseLunge = ({ d }) => {
  const back = Math.sin((Math.PI / 2) * Math.min(1, d * 1.3)), hip = [mix(130, 103, d), mix(109.5, 151, d ** 1.8)], torso = mix(88, 80, d), rear = onToes([mix(146, 51, back), 202 - 9 * Math.sin(Math.PI * back)], mix(0, -72, back)), hand = plus(at(hip, torso, 60), -2, 63);
  return side({ hip, torso, farLeg: rear, nearLeg: { ankle: [136, 198] }, farArm: straight(plus(hand, 9, -2)), nearArm: straight(hand) }) + dumbbell(plus(hand, 0, 4));
};
/** Both hands together in front of the chest, seen from the front: arms for the figure and the same arms again before the trunk. */
const clasped = (neck) => {
  const arm = (s) => [plus(neck, s * 17, 5), plus(neck, s * 26, 32), plus(neck, s * 5, 22)];
  return { arms: { leftArm: { elbow: arm(-1)[1], hand: arm(-1)[2] }, rightArm: { elbow: arm(1)[1], hand: arm(1)[2] } }, before: inFront(...arm(-1)) + inFront(...arm(1)) };
};
/** From the front: a wide step to the right, the left leg stays long. e: the bent knee falls in. */
const sideLunge = ({ d, e }) => {
  const x = mix(73, 147, d), y = 198 - Math.sqrt(89.5 ** 2 - (x - 9 - 61) ** 2), step = Math.sin((Math.PI / 2) * Math.min(1, d * 1.4)), foot = [mix(85, 174, step), 198 - 12 * Math.sin(Math.PI * step)], neck = [x + 5 * d, y - mix(62, 51, d)], c = clasped(neck);
  return front({ neck, hip: [x, y], ...c.arms, leftLeg: { ankle: [61, 198], bend: "none", front: 1 }, rightLeg: { ankle: foot, knee: [mix(x + 10, foot[0] + 3, d) - 27 * e, y + mix(45, 11, d) + 4 * e], front: 1 } }) + c.before;
};
/** On the back, heels on a towel: hips up (0), legs long (1). e: the hips sink. */
const slidingCurl = ({ d, e }) => {
  const shoulder = [46, 194], a = mix(mix(25, 7, d), 0, e), hip = at(shoulder, a, 60), ankle = [mix(138, 187, d), 196];
  return `<rect class="load" x="${ankle[0] - 12}" y="202" width="28" height="5" rx="2"/>` + side({ hip, torso: 180 + a, head: 180, farLeg: { ankle: plus(ankle, 5, 0), bend: "u", foot: mix(48, 72, d) }, nearLeg: { ankle, bend: "u", foot: mix(48, 72, d) }, nearArm: straight([107, 201]) });
};
/** From above, looking up on the canvas; the band pulls from the left. d = 1: arms long. e: the trunk turns to the band. */
const pallofPoints = ({ d, e }) => {
  const c = [132, 150], t = (38 * e * Math.PI) / 180, p = (x, y) => [c[0] + x * Math.cos(t) - y * Math.sin(t), c[1] - x * Math.sin(t) - y * Math.cos(t)];
  return { p, hands: p(0, mix(30, 80, d)), elbow: (s) => p(s * mix(36, 15, d), mix(16, 42, d)), shoulder: (s) => p(s * 25, 2) };
};
const pallofAbove = (state) => {
  const { p, hands, elbow, shoulder } = pallofPoints(state), foot = (s) => `<path class="spine" style="stroke:var(--f-far);stroke-width:15" d="M${132 + s * 22} 156V128"/>`;
  return `<rect class="gear" x="8" y="84" width="20" height="20" rx="4"/>` + foot(-1) + foot(1) + band([28, 94], hands)
    + `<path class="spine" style="stroke-width:28" d="M${shoulder(-1)}L${shoulder(1)}"/>` + inFront(shoulder(-1), elbow(-1), hands) + inFront(shoulder(1), elbow(1), hands) + `<circle class="ink halo" cx="${p(0, 4)[0]}" cy="${p(0, 4)[1]}" r="16"/>`;
};
/** From the front, the hands before the chest. */
const pallofFront = () => {
  const c = clasped([136, 52]);
  return `<path class="wall" d="M26 40V206"/>` + front({ neck: [136, 52], hip: [136, 113], ...c.arms, leftLeg: { ankle: [116, 198], knee: [117, 156], front: 1 }, rightLeg: { ankle: [156, 198], knee: [155, 156], front: 1 } }) + band([26, 74], [130, 74]) + c.before + `<circle class="load" cx="136" cy="74" r="6"/>`;
};
/** Height of the hip in the squat jump: at the bottom of the dip, at take-off, at the top, touching down with the knees a little bent, and after a landing on stiff legs. */
const LEAP = { low: 144, off: 101, top: 67, touch: 104, stiff: 111 };
/**
 * 0 standing, 1 dip, 2 take-off, 3 in the air, 4 touching down, 5 landed in the half squat, 6 = 0. e: landing on stiff legs.
 * From 1 to 5 d must run evenly (jump below): the legs push the hip up faster and faster, in the air only gravity acts, and the legs catch it again.
 */
const squatJump = ({ d, e }) => {
  const stand = { hip: [112, 109.5], torso: 88, foot: 0, arm: -84 }, low = { hip: [95, LEAP.low], torso: 56, foot: 0, arm: -8 };
  const list = [stand, { ...low, arm: -135 }, { hip: [119, LEAP.off], torso: 82, foot: -48, arm: 10 }, { hip: [119, LEAP.top], torso: 86, foot: -50, arm: 38 },
    { hip: [114, LEAP.touch], torso: mix(76, 84, e), foot: -38, arm: mix(14, -18, e) }, blend(low, { hip: [110, LEAP.stiff], torso: 80, foot: 0, arm: -30 }, e), stand];
  const phase = ((d % 6) + 6) % 6, i = Math.floor(phase), x = phase - i, turn = (k) => (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, k)))) / 2, flying = i > 0 && i < 5;
  const p = blend(list[i], list[i + 1], flying ? turn(x) : x), y = flying && mix(list[i].hip[1], list[i + 1].hip[1], i === 1 || i === 3 ? x * x : 1 - (1 - x) ** 2);
  const foot = i === 1 ? mix(0, -48, turn((x - 0.4) / 0.6)) : i === 4 ? mix(-38, 0, turn(x / 0.6)) : p.foot; // the heels leave the ground late and come down early
  const near = onToes([134, 202 - (i === 2 ? LEAP.off - y : i === 3 ? (LEAP.off - LEAP.top) * (1 - x * x) : 0)], foot), hipX = p.hip[0], far = near.ankle[0] + 6 - hipX;
  const hip = [hipX, Math.max(flying ? y : p.hip[1], near.ankle[1] - Math.sqrt(89.5 ** 2 - far ** 2))], shoulder = at(hip, p.torso, 60);
  return side({ hip, torso: p.torso, farLeg: { ...near, ankle: plus(near.ankle, 6, 0) }, nearLeg: near, farArm: straight(at(shoulder, p.arm + 5, 62)), nearArm: straight(at(shoulder, p.arm, 62)) });
};
/** One squat jump from standing at second s and phase d on: dip, push, up, down, landing. */
const jump = (s, d, stiff) => {
  const high = LEAP.off - LEAP.top, fall = LEAP.touch - LEAP.top, times = [0.55, pushTime(high, LEAP.low - LEAP.off), airTime(high), airTime(fall), pushTime(fall, (stiff ? LEAP.stiff : LEAP.low) - LEAP.touch)];
  return [[s, d], ...times.map((_, i) => [s + times.slice(0, i + 1).reduce((a, b) => a + b), d + i + 1, ...(i ? ["even"] : [])])];
};
/** From the front, landed. e: the knees fall in. */
const landFront = ({ e }) => {
  const w = mix(29, 13, e), c = clasped([120, 92]);
  return front({ neck: [120, 92], hip: [120, 150], ...c.arms, leftLeg: { ankle: [97, 198], knee: [120 - w, 160], front: 1 }, rightLeg: { ankle: [143, 198], knee: [120 + w, 160], front: 1 } }) + c.before;
};
const upright = { leftLeg: { ankle: [109, 198], bend: "none", front: 1 }, rightLeg: { ankle: [131, 198], bend: "none", front: 1 } };
/** From the front: arms towards the viewer (0) to spread wide (1). e: the shoulders rise. */
const pullApart = ({ d, e }) => {
  const y = 53 - 10 * e, turn = (mix(4, 88, d) * Math.PI) / 180, long = (s, l) => [120 + s * (17 + l * Math.sin(turn)), y + (l * Math.cos(turn)) / 9], arm = (s) => ({ elbow: long(s, 33), hand: long(s, 63) });
  const l = arm(-1), r = arm(1);
  return front({ neck: [120, 49], hip: [120, 110], shrug: 10 * e, leftArm: l, rightArm: r, ...upright }) + band(l.hand, mixP([120, l.hand[1]], [120, 62], d), r.hand) + [l, r].map((a) => `<circle class="ink" cx="${a.hand[0]}" cy="${a.hand[1]}" r="${mix(8, 5.5, d)}"/>`).join("");
};
/** From the front, elbow at the side: forearm before the belly (0) to turned out (1). e: the elbow leaves the body. */
const rotateOut = ({ d, e }) => {
  const shoulder = [145, 53], elbow = at(shoulder, -80 + 42 * e, 33), a = (mix(-72, 62, d) * Math.PI) / 180, hand = plus(elbow, 31 * Math.sin(a), 7 * Math.cos(a) - 4 * e);
  return `<path class="wall" d="M26 30V206"/>` + front({ neck: [128, 49], hip: [128, 110], leftArm: { hand: [113, 107], elbow: [89, 84] }, rightArm: { elbow, hand }, leftLeg: { ankle: [117, 198], bend: "none", front: 1 }, rightLeg: { ankle: [139, 198], bend: "none", front: 1 } })
    + band([26, 88], hand) + inFront(shoulder, elbow, hand);
};
/** Back at the wall, turning around the heels: toes down (0), up (1). err "near": the feet stand closer; otherwise the knees bend. */
const toeRaise = ({ d, e, err }) => {
  const near = err === "near" ? 17 * e : 0, bent = err === "near" ? 0 : e, f = mix(0, 30, d), c = Math.cos((f * Math.PI) / 180), s = Math.sin((f * Math.PI) / 180), heel = [130 - near, 201];
  const ankle = [heel[0] + 3 * c - 3 * s, heel[1] - 3 * s - 3 * c], hip = [89, ankle[1] - Math.sqrt(87.5 ** 2 - (ankle[0] - 87) ** 2) + 17 * bent], shoulder = at(hip, 90, 60);
  return `<path class="wall" d="M72 14V206"/>` + side({ hip, torso: 90, farLeg: { ankle: plus(ankle, 5, 0), foot: f }, nearLeg: { ankle, foot: f }, nearArm: straight(plus(shoulder, 5, 62)) });
};
/** Lying on the side, the upper leg lifts. e: too high, the pelvis tips along. */
/** The lower leg is bent towards the viewer, so it looks short. */
const sideLegRaise = ({ d, e }) => {
  const hip = [138, 192 - 3 * e], a = mix(5, 31, d) + 24 * e;
  return side({ hip, torso: 180 - 9 * e, head: 176 - 14 * e, farArm: straight([17, 200]), farLeg: { ankle: [200, 199], knee: [171, 196], toViewer: true }, nearLeg: { ankle: at(hip, a, 89), bend: "none", toViewer: true }, nearArm: { hand: [104, 200], elbow: [94, 172 - 4 * e], turned: true } });
};
/** Arms long; feet on the box (0) or hanging free before it (1). e: sunk into the shoulders. */
const deadHang = ({ d, e }) => {
  const sink = 11 * e, y = BAR + 58 + sink, hip = [120, y + 61], l = longLegs(hip), top = BAR + 58 + 61 + 80, foot = (leg, s) => { const ankle = mixP([120 + s * 14, top - 8], leg.ankle, d); return { ...leg, ankle, foot: mix(0, -60, d), front: 1 - d, knee: plus(mixP(plus(hip, s * 9, 0), ankle, 0.51), s * 9 * (1 - d), 0) }; };
  return pullBar + box(74, 166, top) + front({ neck: [120, y], hip, shrug: sink, leftArm: straight([94, BAR]), rightArm: straight([146, BAR]), leftLeg: foot(l.leftLeg, -1), rightLeg: foot(l.rightLeg, 1) });
};
/** A weight in each hand. */
const farmerSide = ({ w }) => {
  const near = stride(w), far = stride(w + 0.5), hip = [112, 113.5 - 1.5 * Math.cos(4 * Math.PI * (w - 0.3))], legAt = (s) => ({ ankle: [hip[0] + s.x, s.y], foot: s.foot });
  return `<g class="beyond">${kettlebell(plus(hip, 11, 0))}</g>` + side({ hip, torso: 90, farLeg: legAt(far), nearLeg: legAt(near), farArm: straight(plus(hip, 11, 0)), nearArm: straight(plus(hip, -2, 4)) }) + kettlebell(plus(hip, -2, 3));
};
const farmerFront = ({ e }) => {
  const up = 11 * e, hand = (s) => [120 + s * 26, 113 - up];
  return front({ neck: [120, 48], hip: [120, 109], shrug: up, leftArm: { hand: hand(-1), bend: "l" }, rightArm: { hand: hand(1), bend: "r" }, ...upright }) + kettlebell(plus(hand(-1), 0, -1)) + kettlebell(plus(hand(1), 0, -1));
};
/** On all fours, the near leg long to the side, so it looks short from here. d = 1: hips back. e: the back rounds. */
const rockBack = ({ d, e }) => {
  const knee = [88, 199], hip = at(knee, mix(88, 131, d), 46), foot = [104, 198], torso = mix(11.5, 15, d);
  return side({ hip, torso, head: mix(4, 0, d) - 36 * e, curve: 40 * e, farLeg: { ankle: [44, 199], knee, foot: 200, work: true }, farArm: straight([150, 201]), nearLeg: { ankle: foot, knee: mixP(hip, foot, 0.51) }, nearArm: straight([143, 201]) });
};
/** From behind: one knee under the hip, the other leg long to the side. */
const rockBehind = () => `<path d="M124 146V197" fill="none" stroke="var(--f-far)" stroke-width="12" stroke-linecap="round"/><circle class="far" cx="107" cy="122" r="13"/>` + leg("ink halo", [128, 152], { ankle: [202, 198], bend: "none", front: 1 }, "")
  + `<path class="spine" style="stroke-width:32" d="M92 148H122"/><path class="spine" style="stroke-width:19" d="M88 152V197"/>`;
/** Kneeling with the feet held, d = 0 upright, 1 caught with the hands. e: the hips bend. */
const nordic = ({ d, e }) => {
  const a = mix(88, 24, d), knee = [74, 199], hip = at(knee, a + 24 * e, 46), torso = a - 30 * e, shoulder = at(hip, torso, 60), reach = smooth((d - 0.45) / 0.55), hand = mixP(at(at(shoulder, torso, -4), torso - 90, 31), [shoulder[0] + 16, 201], reach);
  const legAt = (dx) => ({ knee: plus(knee, dx, 0), ankle: [30 + dx, 199], foot: 200 });
  return side({ hip, torso, farLeg: legAt(5), nearLeg: legAt(0), farArm: { hand: plus(hand, 6, 0), bend: d > 0.4 ? "l" : "d" }, nearArm: { hand, bend: d > 0.4 ? "l" : "d" } }) + `<path class="leg" d="M34 190V160M20 160H48"/><rect class="gear" x="20" y="180" width="28" height="13" rx="6"/>`;
};
/** Knee in front of the line from hip to ankle, wherever the leg points; it comes to rest softly on the floor. */
const kneeAhead = (hip, ankle) => { const [x, y] = joint(hip, ankle, 46, 44, Math.abs(ankle[0] - hip[0]) > Math.abs(ankle[1] - hip[1]) ? (ankle[0] > hip[0] ? "u" : "d") : (ankle[1] > hip[1] ? "r" : "l")); return [x, 199 - (199 - y + Math.hypot(199 - y, 5)) / 2]; };
/** Elbow on the side where `hint` is; to change sides it passes through the straight arm instead of jumping. Not below the floor. */
const elbowAt = (shoulder, hand, hint) => {
  const x = hand[0] - shoulder[0], y = hand[1] - shoulder[1], long = Math.hypot(x, y), side = (x * (hint[1] - shoulder[1]) - y * (hint[0] - shoulder[0])) / long;
  const out = (Math.sqrt(Math.max(0, 32 ** 2 - (long / 2) ** 2)) * Math.tanh(side / 7)) / long;
  return [shoulder[0] + 0.516 * x - y * out, Math.min(199, shoulder[1] + 0.516 * y + x * out)];
};
/** 0 lying, 1 on the elbow, 2 on the hand, 3 hips up, 4 leg swept back to the knee, 5 half kneeling, 6 standing. The kettlebell stays above the shoulder. */
const getUp = ({ d }) => {
  const p = keyed([
    { hip: [122, 194], torso: 180, head: 180, elbow: [92, 197], hand: [122, 200], ankle: [160, 198], far: [210, 197], f: 78 },
    { hip: [122, 194], torso: 146, head: 124, elbow: [70, 192], hand: [100, 201], ankle: [160, 198], far: [210, 197], f: 78 },
    { hip: [122, 194], torso: 124, head: 108, elbow: [74, 172], hand: [57, 201], ankle: [160, 198], far: [210, 197], f: 78 },
    { hip: [122, 166], torso: 152, head: 138, elbow: [62, 170], hand: [56, 201], ankle: [160, 198], far: [204, 197], f: 70 },
    { hip: [107, 160], torso: 158, head: 146, elbow: [54, 170], hand: [50, 201], ankle: [156, 198], far: [48, 199], f: 20 },
    { hip: [106, 153], torso: 90, head: 90, elbow: [112, 125], hand: [118, 155], ankle: [152, 198], far: [60, 199], f: 20 },
    { hip: [140, 109.5], torso: 89, head: 89, elbow: [146, 82], hand: [148, 111], ankle: [152, 198], far: [134, 198], f: 90 }], d);
  const lifted = d > 3 && d < 4 ? 9 : d > 5 && d < 6 ? 17 : 0, far = plus(p.far, 0, -lifted * Math.sin(Math.PI * (d % 1))); // the foot passes over the floor
  const knee = kneeAhead(p.hip, far), shin = angleOf(knee, far); // f: angle between shin and foot
  const shoulder = at(p.hip, p.torso, 60), top = at(shoulder, 89, 63), reach = Math.min(1, 63.9 / Math.hypot(p.hand[0] - shoulder[0], p.hand[1] - shoulder[1])), hand = mixP(shoulder, p.hand, reach);
  const elbow = elbowAt(shoulder, hand, p.elbow);
  return side({ hip: p.hip, torso: p.torso, head: p.head, headOverArm: p.torso < 100, farArm: { hand, elbow, turned: true }, farLeg: { ankle: far, knee, foot: (shin > 90 ? shin - 360 : shin) + p.f }, nearLeg: { ankle: p.ankle, bend: "u" }, nearArm: straight(top) }) + kettlebell(plus(top, 1, 0), 90);
};
/** On the back: both hands hold the kettlebell at the chest (0), press it up (1), then the free arm goes to the floor (2). */
const getUpStart = ({ d }) => {
  const up = Math.min(1, d), free = Math.max(0, d - 1), shoulder = [62, 194], hand = mixP([72, 160], at(shoulder, 89, 63), up), elbow = joint(shoulder, hand, 33, 31, "r");
  const far = mixP(plus(hand, 3, 1), [122, 200], free), farElbow = elbowAt(shoulder, far, mixP([92, 150], [92, 186], free));
  return side({ hip: [122, 194], torso: 180, farArm: { hand: far, elbow: farElbow, turned: true }, farLeg: { ankle: [210, 197], bend: "none", foot: 78 }, nearLeg: { ankle: [160, 198], bend: "u" }, nearArm: { hand, elbow, turned: true } }) + kettlebell(plus(hand, 1, 0), 90);
};
/**
 * One dumbbell from the floor to overhead: 0 at the floor, 1 hips stretched, 2 elbow high, 3 caught with soft knees, 4 standing, then down: 5 at the shoulder, 6 hanging, 7 = 0.
 * From 0 to 3 it is one movement without a stop. Elbow and hand are given from the shoulder. err "lean": leaning back at the top.
 */
const snatch = ({ d, e, err }) => {
  const floor = { hip: [80, 158], torso: 28, elbow: [0, 33], hand: [0, 62], foot: 0, free: 250 }, hang = { hip: [120, 108.6], torso: 88, elbow: [5, 32], hand: [11, 61], foot: 0, free: 262 };
  const p = keyed([floor, { hip: [122, 105], torso: 89, elbow: [6, 32], hand: [12, 60], foot: -22, free: 258 }, { hip: [122, 105.5], torso: 90, elbow: [7, -5], hand: [21, 11], foot: -14, free: 254 },
    { hip: [113, 115], torso: 83, elbow: [6, -32], hand: [11, -62], foot: 0, free: 250 }, { hip: [120, 108.6], torso: 89, elbow: [5, -32], hand: [9, -62], foot: 0, free: 262 },
    { hip: [120, 108.6], torso: 89, elbow: [11, 30], hand: [17, 0], foot: 0, free: 262 }, hang, floor], ((d % 7) + 7) % 7);
  const lean = err === "lean" ? e : 0, round = err ? 0 : e, hip = plus(p.hip, 8 * lean, 0), torso = p.torso + 16 * lean, shoulder = at(hip, torso, 60), hand = plus(shoulder, ...p.hand), near = onToes([138, 202], p.foot);
  return side({ hip, torso, head: torso - 34 * round, curve: 34 * round, headOverArm: true, farLeg: { ...near, ankle: plus(near.ankle, 6, 0) }, nearLeg: near, farArm: straight(at(shoulder, p.free, 62)), nearArm: { elbow: plus(shoulder, ...p.elbow), hand, turned: true } })
    + dumbbell(plus(hand, 0, 4));
};
/** Bent over two dumbbells on the floor; d > 0: the near arm pulls, d < 0: the far one. err "high": the elbow goes too far up, the chest opens. */
const gorillaRow = ({ d, e, err }) => {
  const high = err === "high" ? e : 0, round = err ? 0 : e, hip = [82, 142.5], torso = 13, shoulder = at(hip, torso, 60), low = [shoulder[0] - 4, 192];
  const armAt = (k, dx) => { // the other arm stays long on its dumbbell; pulling, the forearm stays vertical
    const from = joint(shoulder, plus(low, dx, 0), 33, 31, "l"), elbow = at(shoulder, mix(angleOf(shoulder, from) + 360, 159 - 34 * high, k), 33), rest = plus(low, dx, 0), pulled = plus(elbow, 3, 31);
    return { elbow, hand: k ? mixP(plus(elbow, rest[0] - from[0], rest[1] - from[1]), pulled, k) : rest };
  };
  const near = armAt(Math.max(0, d), 0), far = armAt(Math.max(0, -d), 10);
  return `<g class="beyond">${dumbbell(plus(far.hand, 0, 3))}</g>` + side({ hip, torso, head: torso - 34 * round, curve: 34 * round, farLeg: { ankle: [128, 198] }, nearLeg: { ankle: [118, 198] }, farArm: far, nearArm: near }) + dumbbell(plus(near.hand, 0, 4));
};
/** Dumbbell turned around the vertical: 0 across, 90 pointing at the viewer, 180 across again. */
const turnedBell = ([x, y], angle) => {
  const c = Math.cos((angle * Math.PI) / 180), s = Math.sin((angle * Math.PI) / 180), w = 9 * Math.abs(c) + 18 * s, end = (k) => `<rect x="${x + k * 15.5 * c - w / 2}" y="${y - 9}" width="${w}" height="18" rx="2.5"/>`;
  return `<g class="load">${end(-1)}<rect x="${x - 13 * Math.abs(c)}" y="${y - 2.5}" width="${26 * Math.abs(c)}" height="5"/>${end(1)}</g>`;
};
/** From the front: palms to the face before the shoulders (0), elbows out to the side, palms forward overhead (1). */
const arnold = ({ d }) => {
  const p = keyed([{ elbow: [4, 28], hand: [8, 0] }, { elbow: [30, 9], hand: [29, -21] }, { elbow: [8, -32], hand: [10, -63] }], 2 * d), arm = (s) => ({ shoulder: [120 + s * 17, 51], elbow: [120 + s * (17 + p.elbow[0]), 51 + p.elbow[1]], hand: [120 + s * (17 + p.hand[0]), 51 + p.hand[1]] });
  const edge = mix(17, 12, smooth(d * 2)), turn = 180 * smooth(d / 0.8), before = (a) => { const path = `d="M${a.shoulder}L${a.elbow}L${a.hand}" fill="none" stroke-linecap="round" stroke-linejoin="round"`; return `<path ${path} stroke="var(--f-ground)" stroke-width="${edge}"/><path ${path} stroke="var(--f-ink)" stroke-width="12"/>`; };
  const l = arm(-1), r = arm(1);
  return front({ neck: [120, 47], hip: [120, 109], leftArm: l, rightArm: r, ...upright }) + before(l) + before(r) + turnedBell(plus(l.hand, 0, -4), 180 - turn) + turnedBell(plus(r.hand, 0, -4), turn);
};
/** From the front: a dumbbell in both hands from beside the hip (0) to above the other shoulder (1), the trunk turns with it. e: the rear foot stays flat and its knee twists. */
const chop = ({ d, e }) => {
  const p = keyed([{ neck: [107, 62], hip: [115, 122], wide: 0.74, tilt: -6, hands: [85, 119], l: [94, 160], r: [142, 160], foot: 0 }, { neck: [116, 53], hip: [118, 114], wide: 1, tilt: -3, hands: [121, 80], l: [100, 157], r: [141, 156], foot: 0.4 },
    { neck: [125, 47], hip: [122, 109], wide: 0.68, tilt: -7, hands: [153, 0], l: [108, 153], r: [139, 154], foot: 1 }], 2 * d);
  const t = (p.tilt * Math.PI) / 180, shoulder = (s) => plus(p.neck, s * 17 * p.wide * Math.cos(t) - 4 * Math.sin(t), 4 * Math.cos(t) + s * 17 * p.wide * Math.sin(t)), l = shoulder(-1), r = shoulder(1), middle = mixP(l, r, 0.5);
  const elbow = (a, s) => plus(mixP(a, p.hands, 0.52), s * 2, 0), arms = [{ elbow: elbow(l, -1), hand: p.hands }, { elbow: elbow(r, 1), hand: p.hands }];
  return front({ neck: p.neck, hip: p.hip, wide: p.wide, tilt: p.tilt, leftArm: arms[0], rightArm: arms[1], leftLeg: { ankle: [97 + 4 * p.foot * (1 - e), 198 - 6 * p.foot * (1 - e)], knee: plus(p.l, 9 * e * p.foot, 2 * e), front: 1 }, rightLeg: { ankle: [144, 198], knee: p.r, front: 1 } })
    + inFront(l, arms[0].elbow, p.hands) + inFront(r, arms[1].elbow, p.hands) + `<g transform="rotate(${keyed([202, 150, 28], 2 * d)} ${p.hands})">${dumbbell(p.hands)}</g><circle class="ink" cx="${p.hands[0]}" cy="${p.hands[1]}" r="7"/>`;
};
// ---------- poses: Tier-Zirkel ----------
/** Palm on the floor from the wrist to the finger tips; turn: 180 = fingers point back. lift: the wrist rises, the fingers stay. */
const palm = (wrist, turn = 0) => `<path class="spine" style="stroke-width:8" d="M${wrist}L${plus([wrist[0], 202.5], turn ? -13 : 13, 0)}"/>`;
/** On all fours, the shoulders rock from behind the hands (0) to in front of them (1). err "back": the fingers point back; "lift": the heels of the hands rise (e). */
const wristRock = ({ d, e, err }) => {
  const knee = [86, 199], hip = at(knee, mix(100, 74, d), 46), hand = [150, 200 - (err === "lift" ? 9 * e : 0)], shoulder = joint(hip, hand, 60, 63, "u");
  return palm(hand, err === "back" ? 180 : 0) + side({ hip, torso: angleOf(hip, shoulder), head: angleOf(hip, shoulder) - 6, farLeg: { ankle: [50, 199], knee: plus(knee, 6, 0), foot: 200 }, nearLeg: { ankle: [42, 199], knee, foot: 200 }, farArm: straight(plus(hand, 8, 0)), nearArm: straight(hand) });
};
const mat = (x1, x2) => `<rect class="gear" x="${x1}" y="197" width="${x2 - x1}" height="9" rx="3"/>`;
/** 0 squatting with the knees on the upper arms, 1 weight on the hands, the toes touch lightly, 2 both feet in the air. e: looking down between the hands. */
const crow = ({ d, e }) => {
  const p = keyed([
    { hip: [86, 149], torso: 6, head: 24, ankle: [97, 186.5], foot: -52, curve: 14 },
    { hip: [99, 136], torso: -9, head: 14, ankle: [98, 186], foot: -58, curve: 17 },
    { hip: [104, 131], torso: -15, head: 10, ankle: [96, 164], foot: -150, curve: 18 }], d);
  return mat(182, 228) + palm([142, 201]) + side({ hip: p.hip, torso: p.torso, head: p.head - 75 * e, curve: p.curve, nearLeg: { ankle: p.ankle, foot: p.foot, bend: "r", toes: Math.max(0, Math.min(1, 3 * (1.2 - d))) }, nearArm: { hand: [142, 201], bend: "l" } });
};
/** Feet on the wall, hips over the shoulders; d = 1: head close to the floor, in front of the hands. e: the hips sink towards the wall. */
const wallPike = ({ d, e }) => {
  const ankle = [33, 98 + 30 * e], hip = at(ankle, mix(13, -3, d) + 3 * e, 89), torso = mix(-80, -69, d) + 34 * e, shoulder = at(hip, torso, 60), hand = [131 + 34 * e, 201];
  return wall(16) + side({ hip, torso, head: mix(-84, -58, d) + 28 * e, headOverArm: true, farLeg: { ankle: plus(ankle, 0, 6), bend: "none", foot: -90 }, nearLeg: { ankle, bend: "none", foot: -90 },
    farArm: { hand: plus(hand, 7, -4), bend: "l" }, nearArm: { hand, bend: "l" } });
};
/** From the plank with the feet at the wall (0) up to the handstand, chest to the wall (1): one stiff line that gets steeper, hands and feet take turns. e: hollow back. */
const wallWalk = ({ d, e }) => {
  const steps = 5, lean = mix(17, -86, d), rad = (lean * Math.PI) / 180, u = d * steps, calm = smooth(Math.min(1, 5 * Math.min(d, 1 - d)));
  const walked = (v) => { const i = Math.floor(v), x = v - i; return { on: i + smooth(Math.min(1, 2 * x)), up: x < 0.5 ? Math.sin(2 * Math.PI * x) ** 2 : 0 }; };
  /** How far a limb is ahead of the body, in steps, and how high it is lifted. */
  const limbAt = (half) => { const { on, up } = walked(u + half); return { ahead: (on - half - u - 0.25) * calm, up: up * calm }; };
  const sole = lean + 180 + mix(90, 22, d), tip = (sole * Math.PI) / 180, foot = Math.max(33, 28.5 - 16 * Math.cos(tip) - 4 * Math.sin(tip)); // first the balls of the feet push against the wall, at the top only the toes touch it
  const a = limbAt(0), b = limbAt(0.5), body = 60 + mix(89.8, 81, calm), shoulder = [foot + body * Math.cos(rad), 140 - 2 * (1 - calm)], ankleY = shoulder[1] + body * Math.sin(rad), torso = lean;
  const handAt = (s) => ({ hand: [shoulder[0] - 27 * s.ahead, 201 - 5 * s.up], bend: "l" }), footAt = (s) => ({ ankle: [foot + 4 * s.up, ankleY - 36 * s.ahead], bend: lean < -45 ? "l" : "d", foot: sole - 360 });
  const hip = at(shoulder, lean + 180, 60);
  return wall(16, -30) + side({ hip, torso, head: mix(8, -78, d) - 14 * e, headOverArm: true, bow: 26 * e, farLeg: footAt(a), nearLeg: footAt(b), farArm: handAt(b), nearArm: handAt(a) });
};
/** Push-up in which one knee comes to the elbow: d > 0 the near one, d < 0 the far one. e: the hips rise. */
const spiderman = ({ d, e }) => {
  const k = Math.abs(d), ankle = [21.5, 185.6], slope = mix(18, 7, k) + 9 * e, hip = at(ankle, slope, 89), torso = slope - 20 * e, shoulder = at(hip, torso, 60);
  const legAt = (x) => { const s = Math.max(0, x), long = at(ankle, slope, 44); return s ? { knee: mixP(long, plus(hip, 36, 2), s), ankle: mixP(ankle, plus(hip, -4, 8), s), foot: mix(-72, -165, s), toes: Math.max(0, 1 - 4 * s) } : { ankle, bend: "none", foot: -72, toes: 1 }; };
  return side({ hip, torso, head: torso + 4, farLeg: legAt(-d), nearLeg: legAt(d), farArm: { hand: [174, 201], bend: "l" }, nearArm: { hand: [168, 201], bend: "l" } });
};
/** The same from above: the knee travels outside the body. */
const spidermanAbove = ({ d }) => {
  const k = Math.abs(d), elbow = (s) => [120 + s * mix(28, 40.3, k), mix(50, 73.3, k)];
  const legAt = (s, x) => { const u = Math.max(0, x); return { ankle: mixP([120 + s * 8, 197], [120 + s * 36, 130], u), knee: mixP([120 + s * 8.5, 153], [120 + s * 44, 92], u), above: mix(6, 14, u) }; };
  return front({ neck: [120, 46], hip: [120, 108], leftArm: { hand: [82, 49], elbow: elbow(-1) }, rightArm: { hand: [158, 49], elbow: elbow(1) }, leftLeg: legAt(-1, -d), rightLeg: legAt(1, d) });
};
/** From above, hands wide: the chest goes to one hand (d = 1 right, -1 left), the other arm gets long. e: that arm bends too. */
const archer = ({ d, e }) => {
  const x = 120 + 26 * d, k = Math.abs(d), hands = [66, 174], y = 52;
  const armAt = (s) => {
    const hand = [hands[s < 0 ? 0 : 1], y - 2], shoulder = [x + s * 17, y + 4], near = Math.max(0, s * d), mid = mixP(shoulder, hand, 0.516);
    return { hand, elbow: plus(mixP(mid, plus(shoulder, s * 19, 27), near), 0, Math.max(0, -s * d) * 24 * e + 5 * (1 - k)) };
  };
  return front({ neck: [x, y], hip: [120 + 15 * d, 113], leftArm: armAt(-1), rightArm: armAt(1), leftLeg: { ankle: [108, 201], bend: "none", above: 6 }, rightLeg: { ankle: [132, 201], bend: "none", above: 6 } });
};
/** Sitting low between hands and feet (0) to hips up and one arm over the head (1). e: the hips sink. */
const crabReach = ({ d, e }) => {
  const hand = [72, 201], hip = plus(mixP([116, 178], [132, 143], d), -3 * e, 27 * e), shoulder = joint(hip, hand, 60, 63, "l"), torso = angleOf(hip, shoulder);
  return side({ hip, torso, head: mix(112, 208, d), farLeg: { ankle: [178, 198], bend: "u" }, nearLeg: { ankle: [168, 198], bend: "u" }, farArm: straight(hand), nearArm: straight(at(shoulder, mix(-84, 152, d), mix(61, 63, d))) });
};
/** On all fours, knees on the floor (0) or a little above it (1); from 1 to 2 one hand lifts. e: the hips rise. */
const bearHold = ({ d, e }) => {
  const up = Math.min(1, d), tap = Math.max(0, d - 1), toe = onToes([44, 202], -70), knee = [mix(86, 87.5, up), mix(199, 190, up) - 13 * e], hip = plus(at(knee, 87, 46), 0, -8 * e), hand = [149, 201], shoulder = joint(hip, hand, 60, 63, "u"), torso = angleOf(hip, shoulder);
  return side({ hip, torso, head: torso - 4 - 14 * e, farLeg: { ankle: plus(toe.ankle, 6, 0), knee: plus(knee, 6, 0), foot: toe.foot, toes: 1 }, nearLeg: { ...toe, knee, toes: 1 }, farArm: { hand: plus(hand, 8 + 14 * tap, -24 * tap), bend: "l" }, nearArm: straight(hand) });
};
/** One limb of the crawl: on the floor for 60 % of the cycle, then forward through the air. */
const crawlStep = (w) => { const p = ((w % 1) + 1) % 1, reach = 13; if (p < 0.6) return { x: mix(reach, -reach, p / 0.6), up: 0 }; const k = (p - 0.6) / 0.4; return { x: mix(-reach, reach, smooth(k)), up: Math.sin(Math.PI * k) ** 2 }; };
/** Crawling with the knees just above the floor, opposite hand and foot together. e: the hips stand high. */
const bearCrawl = ({ w, e }) => {
  const one = crawlStep(w), two = crawlStep(w + 0.5), shoulder = [150, 139], torso = 9 - 24 * e, hip = at(shoulder, 180 + torso, 60);
  const handAt = (s, dx) => ({ hand: [150 + dx + s.x, 201 - 7 * s.up], bend: "l" }), footAt = (s, dx) => ({ ankle: [44 + dx + s.x, 185.6 - 5 * s.up], bend: "d", foot: -68, toes: 1 - s.up });
  return side({ hip, torso, head: torso + 2 - 16 * e, farLeg: footAt(one, 4), nearLeg: footAt(two, 0), farArm: handAt(two, 5), nearArm: handAt(one, 0) });
};
/** On the back, elbows on the floor beside the body: pressing them down lifts the upper back (1). e: the hips push up instead. */
const backWidow = ({ d, e }) => {
  const hip = [122, 194 - 24 * e], torso = mix(180, 167, d) + 13 * e, shoulder = at(hip, torso, 60), elbow = [86, 200];
  return side({ hip, torso, head: mix(180, 158, d) + 14 * e, curve: 13 * d + 2 * e, farLeg: { ankle: [176, 198], bend: "u" }, nearLeg: { ankle: [168, 198], bend: "u" }, nearArm: { elbow, hand: plus(mixP(elbow, shoulder, 0.08), 0, -30), turned: true } });
};
/** From above: the elbows lie about 50° from the body, the fists point up. */
const backWidowAbove = () => front({ neck: [120, 62], hip: [120, 122], leftArm: { elbow: [78, 86], hand: [83, 76] }, rightArm: { elbow: [162, 86], hand: [157, 76] },
  leftLeg: { knee: [107, 154], ankle: [107, 178], front: 1 }, rightLeg: { knee: [133, 154], ankle: [133, 178], front: 1 } });
/** Face down, from above: arms long over the head (0), out in a wide arc to the hips (1). e: the shoulders rise to the ears. */
const swimmer = ({ d, e }) => {
  const a = mix(68, -72, d), arm = (s) => { const dir = (x) => (s > 0 ? x : 180 - x), elbow = at([120 + s * 17, 66 - 11 * e], dir(a), 33); return { elbow, hand: at(elbow, dir(a + 6 - 16 * d), 30) }; };
  return front({ neck: [120, 62], hip: [120, 122], shrug: 11 * e, leftArm: arm(-1), rightArm: arm(1), leftLeg: { ankle: [108, 210], bend: "none", above: 15 }, rightLeg: { ankle: [132, 210], bend: "none", above: 15 } });
};
/** Hollow position rocking as one piece: d = 1 onto the shoulders, -1 towards the feet. e: the lower back flattens and gives way. */
const hollowRock = ({ d, e }) => {
  const r = 9 * d, hip = [116 - 3 * d, 194.5 - 1.5 * d * d], torso = 162 + r, shoulder = at(hip, torso, 60), a = 134 + r, legs = 17 + r - 8 * e;
  return side({ hip, torso, head: 152 + r, curve: -6 + 44 * e, farArm: straight(at(shoulder, a + 8, 62)), farLeg: { ankle: at(hip, legs + 3, 88), bend: "none", foot: legs + 44 }, nearLeg: { ankle: at(hip, legs, 88), bend: "none", foot: legs + 44 }, nearArm: straight(at(shoulder, a, 63)), headOverArm: true });
};
/** Shared with the pictograms (build-icons.mjs). */
export const poses = { gobletSide, splitSquat, reverseLunge, sideLunge, slidingCurl, pallofFront, squatJump, pullApart, rotateOut, toeRaise, sideLegRaise, deadHang, farmerSide, rockBack, nordic, getUp, snatch, gorillaRow, arnold, chop,
  wristRock, crow, wallPike, wallWalk, archer, crabReach, bearHold, bearCrawl, backWidow, swimmer, hollowRock, spidermanAbove };

// ---------- scenes ----------
// view: a pose above, with a label if it is not the main view; cues: one scene per technique point, in the order of the app;
// wrong: [from, to, text] shows the mistake in red before the point; beside: distance of a line from the body (0 = through it);
// walks: steps per second; stride: how far the ground passes by per cycle (default: walking upright);
// loop: the whole movement for the app, where it takes more than the intro with a way back; mark: replaces the marker from focus.js, a list of { on | line | arrow | arc, o? } depending on joints and pose.
const FRONT = "Von vorn", ABOVE = "Von oben", SIDE = "Von der Seite";
const both = (a, b, more) => () => [a, b].map((on) => ({ on, ...more }));
/** Arrows at the knee: red where it falls to, green where it belongs. */
const kneeArrow = (j, p, bad) => [{ arrow: plus(j.knee, bad ? 38 : 15, 0), angle: bad ? 180 : 0 }];
const kneeArrows = (j, p, bad) => ["far knee", "knee"].map((k, i) => ({ arrow: plus(j[k], (i ? 1 : -1) * (bad ? 38 : 14), 0), angle: (i ? 0 : 180) + (bad ? 180 : 0) }));
const BEHIND = "Von hinten", roundBack = "Der Rücken wird rund.";
/** Marks the back while it is wrong, afterwards the joint the point is about. */
const backOr = (on, more) => (j, p, bad) => [bad ? { line: ["hip", "neck"] } : { on, ...more }];
/** Hops from second s and phase `from` on; one number per contact with the floor, 1 = with the mistake. Starts and ends at the lowest point. Returns { dur, d, e }. */
const hops = (contacts, { s = 0, from, err = "good", rest = 0 }) => {
  const half = (e) => mix(HOP.floor.good, HOP.floor[err], e) / 2, air = airTime(HOP.high), d = [[0, from], [s, from]], e = [[0, contacts[0]], [s, contacts[0]]];
  let t = s, k = from;
  contacts.slice(1).forEach((next, i) => {
    const steps = [half(contacts[i]), air, air, half(next)];
    e.push([t + steps[0], contacts[i]], [t + steps[0] + 2 * air, next]);
    for (const step of steps) d.push([(t += step), (k += 1), "even"]);
  });
  return { dur: t + rest, d, e };
};
const good = (n) => Array(n + 1).fill(0);

export default {
  // ---------- Einheit 1A ----------
  "goblet-squat": {
    title: "Goblet Squat", lead: "Kettlebell eng vor der Brust halten und zwischen die Beine setzen.", view: gobletSide,
    intro: { dur: 3.3, d: reps(rep(0.5, 1.2, 0.15, 0.95)) },
    cues: [
      { dur: 4.4, d: [[0, 0], [2.9, 0], [4.2, 1]] },
      { dur: 6.4, view: gobletFront, label: FRONT, e: mistake(0.5, 0.7, 1.4, 1), wrong: [0.7, 2.9, "Die Knie fallen nach innen."],
        mark: kneeArrows },
      { dur: 4.6, d: [[0, 1], [0.3, 1], [1.3, 0], [1.6, 0], [3.4, 1]] },
      { dur: 6.2, e: mistake(0.4, 0.9, 1.3, 0.9), wrong: [0.6, 2.8, "Zu tief: unten wird der Rücken rund."], mark: (j, p, bad) => [bad ? { line: ["hip", "neck"] } : { on: "hip" }] },
    ],
    outro: { dur: 6.4, d: [[0, 1], [0.2, 1], [1.3, 0], ...rep(1.6, 1.3, 0.2, 1)] },
  },
  "rdl-kh": {
    title: "Rumänisches Kreuzheben", lead: "Hüfte nach hinten schieben, bis die Hanteln knapp unter den Knien sind.", view: rdl(false),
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
    title: "Wadenheben stehend", lead: "Einbeinig auf der Stufe, Ferse tief absenken und ganz hoch.", view: calfRaise(true), scale: 0.86, dx: 6,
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
    title: "Liegestütz", lead: "Den ganzen Körper wie ein Brett bewegen, Brust fast bis zum Boden.", view: pushUp(false),
    intro: { dur: 3.4, d: reps(rep(0.4, 1.3, 0.15, 0.95)) },
    cues: [
      { dur: 5.8, e: mistake(0.3, 0.8, 1.4, 0.8), wrong: [0.5, 2.6, "Die Hüfte hängt durch."] },
      { dur: 5, d: [[0, 0], [0.4, 0], [2.6, 1], [3, 1], [4.2, 0]], mark: () => [{ on: "shoulder", push: -90 }] },
      { dur: 6.2, view: pushUpAbove(), label: ABOVE, noFloor: true, e: mistake(0.4, 0.8, 1.5, 0.9), wrong: [0.6, 2.8, "Die Ellbogen stehen seitlich ab."],
        mark: (j) => [{ arc: j["far shoulder"], to: j["far elbow"], side: -1 }, { arc: j.shoulder, to: j.elbow, side: 1 }] },
      { dur: 4.2, d: reps(rep(0.7, 1.3, 0.2, 1)) },
    ],
    outro: { dur: 6.2, d: reps(rep(0.2, 1.3, 0.15, 1), rep(3, 1.3, 0.15, 1)) },
  },
  "dead-bug": {
    title: "Dead Bug", lead: "Auf dem Rücken liegen, Arm und Gegenbein langsam strecken.", view: deadBug(false), scale: 0.92, dx: 4,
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
      { dur: 7.4, view: lift("one"), d: [[0, 1], [4.6, 1], [6, 0]], e: [[0, 1], [2, 1], [3, 0]], wrong: [0.4, 2.3, "Mit rundem Rücken aufheben."],
        mark: (j, p, bad) => [bad ? { line: ["hip", "neck"] } : { on: "hand", r: 11 }] },
      { dur: 6, view: carryFront, label: FRONT, e: mistake(0.4, 0.9, 1.4, 0.9), wrong: [0.7, 2.9, "Der Körper neigt sich zum Gewicht."], beside: 0 },
      { dur: 4, view: carryFront, label: FRONT, beside: 0, mark: () => [{ line: ["far shoulder", "shoulder"], extend: 14 }] },
      { dur: 4 },
    ],
    outro: { dur: 5.6 },
  },

  // ---------- Einheit 1B ----------
  "kb-kreuzheben": {
    title: "Kettlebell-Kreuzheben", lead: "Hüfte nach hinten, Kettlebell greifen und den Boden wegdrücken.", view: lift("kb"),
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

  // ---------- Einheit C ----------
  "bankdruecken": {
    title: "KH-Bankdrücken", lead: "Auf der Bank liegen, die Hanteln neben die Brust senken und hochdrücken.", view: benchPress,
    intro: { dur: 3.6, d: reps(rep(0.4, 1.3, 0.2, 1)) },
    cues: [
      { dur: 5.6, view: benchStart, d: [[0, 0], [0.8, 0], [2.6, 2], [3.2, 2], [4.4, 3]] },
      { dur: 4, d: [[0, 0], [0.6, 0], [2, 1]] },
      { dur: 6.2, view: benchAbove, label: ABOVE, noFloor: true, e: mistake(0.4, 0.8, 1.4, 0.9), wrong: [0.6, 2.7, "Die Ellbogen stehen bei 90° ab."],
        mark: (j) => [{ arc: j["far shoulder"], to: j["far elbow"], side: -1 }, { arc: j.shoulder, to: j.elbow, side: 1 }] },
      { dur: 5.4, d: [[0, 1], [0.3, 1], [1.3, 0], [1.6, 0], [4.4, 1]], mark: () => [{ on: "hand", r: 11, push: -90 }] },
      { dur: 6, e: mistake(0.3, 0.7, 1.4, 0.8), d: [[0, 1], [3.4, 1], [4.6, 0]], wrong: [0.5, 2.5, "Der Po hebt von der Bank ab."], mark: (j, p, bad) => [{ on: bad ? "hip" : "foot" }] },
    ],
    outro: { dur: 6.4, d: reps(rep(0.2, 1.3, 0.2, 1), rep(3.1, 1.3, 0.2, 1)) },
  },
  "einbeiniges-rdl": {
    title: "Einbeiniges RDL", lead: "Auf einem Bein stehen, Hüfte nach hinten, das freie Bein bleibt lang.", view: singleHinge(true), scale: 0.92, dx: 6,
    intro: { dur: 4, d: reps(rep(0.4, 1.5, 0.2, 1.3)) },
    cues: [
      { dur: 6.2, view: hingeBehind(true), label: BEHIND, e: mistake(0.5, 0.8, 1.4, 0.9), wrong: [0.7, 2.9, "Die freie Hüfte dreht auf."], mark: pelvisLine, beside: 0 },
      { dur: 4.2, d: [[0, 0], [0.4, 0], [1.9, 1]] },
      { dur: 6, e: mistake(0.3, 0.9, 1.4, 0.9), wrong: [0.5, 2.7, "Der Rücken wird rund, das Bein hängt."], mark: (j, p, bad) => [{ line: bad ? ["hip", "neck"] : ["head", "hip", "ankle"] }] },
      { dur: 4.8, d: [[0, 1], [0.5, 1], [1.9, 0], [2.2, 0], [3.8, 1]] },
    ],
    outro: { dur: 6.6, d: [[0, 1], [0.2, 1], [1.5, 0], ...rep(1.9, 1.5, 0.3, 1.3)] },
  },
  "schulterdruecken-kniend": {
    title: "Drücken halb kniend", lead: "Ein Knie am Boden, Gesäß fest, die Hantel einarmig senkrecht hochdrücken.", view: kneelPress, scale: 0.95,
    intro: { dur: 3.6, d: reps(rep(0.4, 1, 0.3, 1.3)) },
    cues: [
      { dur: 4.2 },
      { dur: 6.2, d: [[0, 0], [0.2, 0], [1.2, 1]], e: mistake(0.6, 0.9, 1.4, 0.9), wrong: [0.8, 3, "Der Körper lehnt sich nach hinten."] },
      { dur: 4.8, d: [[0, 1], [0.4, 1], [1.7, 0], [2, 0], [3.1, 1]] },
      { dur: 4.2, d: [[0, 1], [0.6, 1], [2, 0]], mark: both("knee", "far knee") },
    ],
    outro: { dur: 6.4, d: reps(rep(0.2, 1, 0.3, 1.3), rep(3.1, 1, 0.3, 1.3)) },
  },
  "ab-rollout": {
    title: "Ab-Rollout", lead: "Kniend das Rad nach vorn rollen und mit dem Bauch zurückziehen.", view: rollout, scale: 0.88, dx: -8,
    intro: { dur: 4.2, d: reps(rep(0.4, 1.6, 0.2, 1.5)) },
    cues: [
      { dur: 6.6, err: "wall", d: [[0, 0], [0.3, 0], [1.7, 1]], e: mistake(1.1, 0.8, 1.4, 0.9), wrong: [1.3, 3.4, "Zu weit: der Rücken hängt durch."] },
      { dur: 4 },
      { dur: 4.8, d: [[0, 1], [0.6, 1], [2.2, 0], [2.4, 0], [4, 1]] },
    ],
    outro: { dur: 6.6, d: [[0, 1], [0.2, 1], [1.7, 0], ...rep(2, 1.6, 0.2, 1.5)] },
  },
  "copenhagen": {
    title: "Copenhagen-Seitstütz", lead: "Seitstütz mit dem oberen Bein auf der Bank, Hüfte anheben und halten.", view: copenhagen, scale: 0.84, dx: 10,
    intro: { dur: 3.6, d: [[0, 0], [0.6, 0], [1.8, 1]] },
    cues: [
      { dur: 6.2, e: [[0, 0], [2.4, 0], [3.4, 1], [5, 1], [5.9, 0]], mark: (j, { e }) => [{ on: "knee", o: 1 - e }, { on: "ankle", o: e }] },
      { dur: 3.8 },
      { dur: 5.8, d: [[0, 1], [0.3, 1], [1.2, 0.1], [2.6, 0.1], [3.5, 1]], wrong: [0.6, 2.7, "Die Hüfte sinkt ab."] },
      { dur: 4, mark: () => [{ on: "ankle", r: 11 }] },
    ],
    outro: { dur: 6, d: [[0, 1], [0.3, 1], [1.4, 0], [1.8, 0], [2.9, 1]] },
  },

  // ---------- Phase 2 and 3 ----------
  "pogo-hops": {
    title: "Pogo-Hops", lead: "Kleine, schnelle Sprünge nur aus den Sprunggelenken.", view: pogo, scale: 0.86,
    intro: hops(good(6), { s: 0.2, from: 0, rest: 0.2 }),
    loop: hops(good(1), { from: 0 }),
    cues: [
      hops(good(8), { from: 24 }),
      { ...hops([0, 1, 1, 1, 1, ...good(6)], { s: 0.2, from: 56, err: "heel" }), err: "heel", wrong: [0.4, 2.9, "Die Fersen setzen auf."] },
      { ...hops([0, 1, 1, 1, 1, ...good(6)], { s: 0.2, from: 100, err: "knee" }), err: "knee", wrong: [0.4, 3.4, "Die Knie beugen sich zu tief."] },
      hops(good(8), { from: 144 }),
    ],
    outro: hops(good(11), { s: 0.2, from: 176, rest: 0.4 }),
  },
  "lh-kniebeuge": {
    title: "LH-Kniebeuge", lead: "Die Stange liegt auf dem oberen Rücken: Hüfte nach hinten und unten, dann kraftvoll hoch.", view: backSquat, scale: 0.86,
    intro: { dur: 3.8, d: reps(rep(0.4, 1.4, 0.2, 1.1)) },
    cues: [
      { dur: 5.4, view: backSquatBehind, label: BEHIND, d: [[0, 0], [0.4, 0], [1.9, 1]], say: "Links und rechts je eine, etwa 5 cm unter dem tiefsten Punkt der Stange. Ablegen vorher üben.", mark: () => [52, 188].map((x) => ({ on: [x, 116], r: 17 })) },
      { dur: 6, view: walkOut, d: [[0, 0], [0.7, 0], [1.3, 1], [2.2, 2], [3.1, 3], [4, 4], [4.6, 5]], mark: (j, { d }) => [{ on: [184, 50], r: 13, o: Math.max(0, 1 - Math.max(0, d - 1.5)) }] },
      { dur: 6, d: [[0, 0], [0.1, 0], [1.4, 1]], e: mistake(0.3, 0.9, 1.4, 0.9), wrong: [0.5, 2.7, roundBack], beside: 24 },
      { dur: 6.2, view: backSquatFront, label: FRONT, d: [[0, 1]], e: mistake(0.5, 0.7, 1.4, 1), wrong: [0.7, 2.9, "Die Knie fallen nach innen."],
        mark: kneeArrows },
      { dur: 5, d: [[0, 1], [0.5, 1], [1.7, 0], [2, 0], [3.6, 1]], beside: 0, mark: () => [{ line: [[125, 46], [125, 203]] }] },
      { dur: 4, d: [[0, 1], [0.4, 1], [1.6, 0]] },
    ],
    outro: { dur: 6.6, d: reps(rep(0.2, 1.4, 0.2, 1.1), rep(3.2, 1.4, 0.2, 1.1)) },
  },
  "rdl-lh": {
    title: "Rumänisches Kreuzheben", lead: "Mit der Langhantel: Hüfte nach hinten, die Stange gleitet an den Beinen entlang.", view: rdl(true),
    intro: { dur: 3.6, d: reps(rep(0.4, 1.4, 0.2, 1.1)) },
    cues: [
      { dur: 4.6, view: unrack, d: [[0, 0], [1.2, 0], [2.6, 1], [4.6, 1]], mark: () => [{ on: "hand", r: 25 }] },
      { dur: 4.2, d: [[0, 0], [0.4, 0], [2.2, 1], [2.9, 1], [3.9, 0]] },
      { dur: 6, d: [[0, 0], [0.2, 0], [1.6, 1]], e: mistake(0.3, 1.2, 1.3, 0.9), wrong: [0.5, 2.8, roundBack] },
      { dur: 6, err: "far", e: mistake(0.3, 0.8, 1.3, 0.8), wrong: [0.5, 2.5, "Die Stange hängt weit vor den Beinen."], d: [[0, 1], [3.6, 1], [5, 0]] },
      { dur: 3.8 },
    ],
    outro: { dur: 6.4, d: reps(rep(0.2, 1.4, 0.2, 1.1), rep(3.1, 1.4, 0.2, 1.1)) },
  },
  "kb-swing": {
    title: "Kettlebell-Swing", lead: "Hüfte nach hinten, dann explosiv strecken: die Kettlebell schwingt bis Brusthöhe.", view: swinging, scale: 0.95, dx: -8,
    intro: { dur: 3.6, d: swings(2, 0.4, 0) },
    loop: { dur: swing.period, d: swings(1, 0, 0) },
    cues: [
      { dur: 6.4, err: "squat", e: mistake(0.3, 0.8, 1.4, 0.8), wrong: [0.5, 2.6, "Eine Kniebeuge statt einer Hüftbeuge."], d: swings(1, 4, 2), mark: (j, p, bad) => [bad ? { on: "knee" } : { on: "hip" }] },
      { dur: 6, e: mistake(0.3, 0.9, 1.4, 0.9), wrong: [0.5, 2.7, roundBack] },
      { dur: 6, err: "low", e: mistake(0.3, 0.8, 1.4, 0.8), wrong: [0.5, 2.6, "Die Kettlebell hängt zu tief."] },
      { dur: 3 * swing.period, d: swings(3, 0, 3) },
      { dur: 3.8 },
      { dur: 5, view: setDown, d: [[0, 0], [0.7, 0], [2.6, 1]], mark: () => [{ on: "hand", r: 11 }] },
    ],
    outro: { dur: 6.4, d: swings(4, 0.2, 6) },
  },
  "lh-kreuzheben": {
    title: "LH-Kreuzheben", lead: "Die Stange liegt über der Fußmitte: Spannung aufbauen und den Boden wegdrücken.", view: lift("bar"),
    intro: { dur: 3.8, d: reps(repDown(0.6, 1.1, 0.3, 1.3)) },
    cues: [
      { dur: 4.2 },
      { dur: 4 },
      { dur: 6, e: mistake(0.3, 0.9, 1.4, 0.9), wrong: [0.5, 2.7, roundBack] },
      { dur: 6.4, d: [[0, 1], [0.2, 1], [1, 0.55], [3.9, 0.55], [4.9, 0]], err: "far", e: mistake(0.3, 0.8, 1.4, 0.8), wrong: [0.5, 2.6, "Die Stange schwingt vom Körper weg."] },
    ],
    outro: { dur: 6.6, d: [[0, 0], [0.2, 0], [1.6, 1], [1.8, 1], [2.9, 0], [3.2, 0], [4.6, 1], [4.8, 1], [5.9, 0]] },
  },
  "klimmzug-negativ": {
    title: "Klimmzug-Negativ", lead: "Oben von der Box starten und 4 Sekunden lang kontrolliert ablassen.", view: negative, scale: 0.8,
    intro: { dur: 5.4, d: [[0, 0], [0.7, 0], [4.7, 1]] },
    loop: { dur: 7.4, d: [[0, 0], [0.7, 0], [4.7, 1], [5.2, 1], [7.2, 2]] },
    cues: [
      { dur: 4.6, d: [[0, 1], [0.4, 1], [2.4, 2]], mark: () => [{ on: [152, 159], r: 11 }] },
      { dur: 5.4, d: [[0, 2], [0.5, 2], [4.5, 3]], mark: both("far elbow", "elbow", { r: 11 }) },
      { dur: 4, mark: both("far shoulder", "shoulder", { push: -90 }) },
      { dur: 6.8, d: [[0, 3], [0.3, 3], [1.9, 4], [2.3, 4], [6.3, 5]] },
    ],
    outro: { dur: 7, d: [[0, 5], [0.2, 5], [1.9, 6], [2.3, 6], [6.3, 7]] },
  },
  "dead-bug-kb": {
    title: "Dead Bug mit Kettlebell", lead: "Die Kettlebell ruhig über den Schultern halten, ein Bein langsam strecken.", view: deadBug(true), scale: 0.92, dx: 4,
    intro: { dur: 3.8, d: reps(rep(0.4, 1.4, 0.2, 1.2)) },
    cues: [
      { dur: 5, view: pickUp, d: [[0, 0], [1, 0], [3, 1]], mark: () => [{ on: "hand" }] },
      { dur: 6.4, d: [[0, 0], [0.2, 0], [1.6, 1]], e: mistake(0.5, 1.1, 1.3, 0.9), wrong: [0.7, 3, "Der untere Rücken hebt ab."], beside: 15 },
      { dur: 6, err: "arms", e: mistake(0.3, 0.8, 1.4, 0.8), wrong: [0.5, 2.6, "Die Arme wandern Richtung Kopf."] },
      { dur: 4.8, d: [[0, 1], [0.2, 1], [1.4, 0], [1.6, 0], [3.4, -1]], mark: (j, { d }) => [{ on: d > 0 ? "ankle" : "far ankle", o: Math.min(1, Math.abs(d) * 1.6) }] },
    ],
    outro: { dur: 6.8, d: [[0, -1], [0.2, -1], [1.5, 0], [1.7, 0], [3.1, 1], [3.3, 1], [4.5, 0]] },
  },
  "liegestuetz-fuesse-erhoeht": {
    title: "Liegestütz, Füße erhöht", lead: "Die Füße auf der Bank, der Körper bleibt ein Brett, Brust fast bis zum Boden.", view: pushUp(true),
    intro: { dur: 3.4, d: reps(rep(0.4, 1.3, 0.15, 0.95)) },
    cues: [
      { dur: 5.8, e: mistake(0.3, 0.8, 1.4, 0.8), wrong: [0.5, 2.6, "Die Hüfte hängt durch."] },
      { dur: 6.2, view: pushUpAbove(), label: ABOVE, noFloor: true, e: mistake(0.4, 0.8, 1.5, 0.9), wrong: [0.6, 2.8, "Die Ellbogen stehen seitlich ab."],
        mark: (j) => [{ arc: j["far shoulder"], to: j["far elbow"], side: -1 }, { arc: j.shoulder, to: j.elbow, side: 1 }] },
      { dur: 4.2, d: reps(rep(0.7, 1.3, 0.2, 1)) },
    ],
    outro: { dur: 6.2, d: reps(rep(0.2, 1.3, 0.15, 1), rep(3, 1.3, 0.15, 1)) },
  },
  "box-jump": {
    title: "Box Jump", lead: "Explosiv abspringen, leise in der halben Hocke landen und oben aufrichten.", view: boxJump, scale: 0.76, dx: -6,
    intro: { dur: 4.6, d: [[0, 0], [0.5, 0], ...leap(1.1, 1), [2.6, 4], [3.4, 5]] },
    loop: { dur: 6.8, d: [[0, 0], [0.5, 0], ...leap(1.1, 1), [2.6, 4], [3.4, 5], [4.1, 5], [5.4, 6], [6.5, 7]] },
    cues: [
      { dur: 4.8, d: [[0, 5], [0.6, 5], [1.9, 6], [2.2, 6], [3.3, 7]], mark: () => [{ on: [134, 154], r: 11 }] },
      { dur: 5, view: (p) => boxJump(p), d: [[0, 0], [0.6, 0], [1.5, 1], ...leap(2.9, 1)], mark: (j, { d }) => [{ on: "hip", o: Math.max(0, 1 - Math.max(0, d - 1) * 2) }, { on: "hand", r: 11 }] },
      { dur: 5, d: [[0, 7], [0.4, 7], ...leap(1, 8)] },
      { dur: 6.2, view: boxFront, label: FRONT, e: mistake(0.5, 0.7, 1.4, 1), wrong: [0.7, 2.9, "Die Knie fallen beim Landen nach innen."],
        mark: kneeArrows },
      { dur: 4.2, d: [[0, 11], [0.8, 11], [1.9, 12]] },
    ],
    outro: { dur: 7, d: [[0, 12], [0.3, 12], [1.4, 13], [2.4, 14], [2.8, 14], ...leap(3.4, 15), [4.8, 18], [5.6, 19]] },
  },
  "klimmzug": {
    title: "Klimmzug", lead: "Aus dem langen Hang hochziehen, bis die Brust zur Stange kommt.", view: pullUp, scale: 0.8, dx: 24,
    intro: { dur: 4.2, d: reps(rep(0.5, 1.2, 0.3, 1.6)) },
    cues: [
      { dur: 4.6, d: [[0, 0], [0.8, 0], [1.6, 0.12], [2.6, 0.12], [3.9, 1]], mark: both("far shoulder", "shoulder", { push: -90 }) },
      { dur: 4.2, d: [[0, 1], [0.6, 1], [2.4, 0]] },
      { dur: 6.4, d: [[0, 0], [0.3, 0], [1.2, 0.5], [2.8, 0.5], [3.8, 1]], wrong: [0.9, 2.9, "Nur halb hochgezogen."] },
      { dur: 4.8, d: [[0, 1], [0.6, 1], [3.4, 0]], mark: both("far elbow", "elbow", { r: 11 }) },
    ],
    outro: { dur: 7, d: reps(rep(0.3, 1.2, 0.3, 1.6), rep(3.6, 1.2, 0.3, 1.6)) },
  },

  // ---------- Einheit C zuhause ----------
  "ytw": {
    title: "Y-T-W in Bauchlage", lead: "Auf dem Bauch die Arme als Y, T und W anheben, Schulterblätter zusammen.", view: prone, scale: 0.92, dx: 2,
    intro: { dur: 4, d: reps(rep(0.4, 1.1, 0.9, 1.2)) },
    cues: [
      { dur: 3.8, view: letters, label: ABOVE, noFloor: true, d: [[0, 0]], mark: both("far hand", "hand", { r: 11 }) },
      { dur: 6.2, view: letters, label: ABOVE, noFloor: true, d: [[0, 0], [0.2, 0], [1, 1], [3, 1], [3.8, 2]], mark: both("far elbow", "elbow", { r: 11 }) },
      { dur: 4.4, d: [[0, 0], [0.4, 0], [1.8, 1]] },
      { dur: 6, err: "head", e: mistake(0.3, 0.8, 1.4, 0.8), wrong: [0.5, 2.6, "Der Kopf geht in den Nacken."], mark: () => [{ on: "head", r: 17 }] },
      { dur: 6, err: "arch", e: mistake(0.3, 0.8, 1.4, 0.9), wrong: [0.5, 2.6, "Aus dem Hohlkreuz hochgerissen."], beside: 21 },
    ],
    outro: { dur: 6.8, d: [[0, 1], [0.2, 1], [1.4, 0], ...rep(1.8, 1.1, 1.2, 1.3)] },
  },
  "pike-liegestuetz": {
    title: "Pike-Liegestütz", lead: "Hüfte hoch wie ein umgedrehtes V, den Kopf vor die Hände senken.", view: pike,
    intro: { dur: 3.8, d: reps(rep(0.4, 1.4, 0.2, 1.1)) },
    cues: [
      { dur: 6, e: mistake(0.3, 0.9, 1.4, 0.9), wrong: [0.5, 2.7, "Die Hüfte sinkt ab wie im Liegestütz."] },
      { dur: 4.6, d: [[0, 0], [0.4, 0], [2, 1]] },
      { dur: 6.2, view: pushUpAbove(15), label: ABOVE, noFloor: true, e: mistake(0.4, 0.8, 1.5, 0.9), wrong: [0.6, 2.8, "Die Ellbogen klappen seitlich weg."],
        mark: (j) => [{ arc: j["far shoulder"], to: j["far elbow"], side: -1 }, { arc: j.shoulder, to: j.elbow, side: 1 }] },
      { dur: 6.4, d: [[0, 1], [0.2, 1], [1.2, 0]], err: "arch", e: mistake(0.9, 0.9, 1.3, 0.9), wrong: [1.1, 3.2, "Der Rücken fällt ins Hohlkreuz."] },
      { dur: 3.8 },
      { dur: 4.8, d: [[0, 0], [0.3, 0], [1.6, 1], [1.8, 1], [3.1, 0]], beside: 0, mark: () => [{ line: ["shoulder", "hand"] }] },
    ],
    outro: { dur: 6.4, d: reps(rep(0.2, 1.4, 0.2, 1.1), rep(3.1, 1.4, 0.2, 1.1)) },
  },
  "einbeiniges-rdl-kg": {
    title: "Einbeiniges RDL", lead: "Ohne Gewicht: Hüfte nach hinten, das freie Bein bleibt lang.", view: singleHinge(false), scale: 0.92, dx: 6,
    intro: { dur: 4, d: reps(rep(0.4, 1.5, 0.2, 1.3)) },
    cues: [
      { dur: 6.2, view: hingeBehind(false), label: BEHIND, e: mistake(0.5, 0.8, 1.4, 0.9), wrong: [0.7, 2.9, "Die freie Hüfte dreht auf."], mark: pelvisLine, beside: 0 },
      { dur: 6.8, d: [[0, 0], [0.2, 0], [1.6, 1]], e: mistake(0.5, 1.2, 1.4, 0.9), wrong: [0.9, 3.2, "Der Rücken wird rund, das Bein hängt."], mark: (j, p, bad) => [{ line: bad ? ["hip", "neck"] : ["head", "hip", "ankle"] }] },
      { dur: 4 },
      { dur: 4.8, d: [[0, 1], [0.5, 1], [1.9, 0], [2.2, 0], [3.8, 1]] },
    ],
    outro: { dur: 6.6, d: [[0, 1], [0.2, 1], [1.5, 0], ...rep(1.9, 1.5, 0.3, 1.3)] },
  },
  "einbeinige-glute-bridge": {
    title: "Einbeinige Glute Bridge", lead: "Ein Bein in der Luft, über den Standfuß die Hüfte anheben.", view: bridge(true), scale: 0.96, dx: -4,
    intro: { dur: 3.8, d: reps(rep(0.4, 1, 0.7, 1.1)) },
    cues: [
      { dur: 6, d: [[0, 0], [0.2, 0], [1.1, 0.55], [2.7, 0.55], [3.6, 1]], wrong: [0.7, 2.8, "Das Becken sinkt auf halber Höhe ab."] },
      { dur: 6, e: mistake(0.3, 0.8, 1.4, 0.9), wrong: [0.5, 2.6, "Hohlkreuz: der untere Rücken hebt."], beside: -19 },
      { dur: 4.6, d: [[0, 1], [0.5, 1], [1.6, 0], [1.9, 0], [3, 1]] },
    ],
    outro: { dur: 6.4, d: [[0, 1], [0.4, 1], [1.5, 0], ...rep(1.8, 1, 1, 1.1)] },
  },
  "wadenheben-boden": {
    title: "Wadenheben einbeinig", lead: "Am Boden, eine Hand an der Wand: hoch auf den Großzeh und langsam ab.", view: calfRaise(false), scale: 0.86, dx: 6,
    intro: { dur: 3.8, d: reps(rep(0.4, 0.8, 0.6, 1.5)) },
    cues: [
      { dur: 5, d: [[0, 0], [0.6, 0], [1.4, 1], [2.4, 1], [4.4, 0]] },
      { dur: 6.2, e: mistake(0.3, 0.8, 1.4, 0.8), wrong: [0.5, 2.6, "Das Knie beugt sich und gibt Schwung."], d: [[0, 0], [3.9, 0], [4.7, 1]] },
      { dur: 4.4, d: [[0, 1], [0.6, 1], [2.4, 0]] },
    ],
    outro: { dur: 6.6, d: reps(rep(0.2, 0.8, 0.7, 1.4), rep(3.3, 0.8, 0.7, 1.4)) },
  },
  "hollow-hold": {
    title: "Hollow Hold", lead: "Auf dem Rücken Schultern und Beine leicht anheben und halten.", view: hollow, scale: 0.9, dx: 6,
    intro: { dur: 3.6, d: [[0, 0], [0.6, 0], [1.8, 1]] },
    cues: [
      { dur: 6, e: mistake(0.3, 0.9, 1.4, 0.9), wrong: [0.5, 2.7, "Der untere Rücken hebt ab."], beside: 15 },
      { dur: 4.4, d: [[0, 1], [0.4, 1], [1.5, 0], [1.8, 0], [3, 1]] },
      { dur: 4 },
    ],
    outro: { dur: 5.8, d: [[0, 1], [0.3, 1], [1.4, 0], [1.8, 0], [3, 1]] },
  },
  "stuetz-armheben": {
    title: "Stütz mit Armheben", lead: "In der Liegestützposition abwechselnd einen Arm nach vorn heben.", view: plankReach,
    intro: { dur: 4, d: reps(rep(0.4, 1.1, 0.6, 1.1)) },
    cues: [
      { dur: 4 },
      { dur: 6.2, view: plankFront, label: FRONT, e: mistake(0.4, 0.8, 1.4, 0.9), wrong: [0.6, 2.8, "Die Hüfte dreht mit auf."], beside: 0, mark: plankHips },
      { dur: 4.8, d: [[0, 0], [0.4, 0], [1.6, 1], [2.6, 1], [3.8, 0]] },
      { dur: 5.4, d: [[0, 0], [0.4, 0], [1.7, 1], [3.7, 1], [5, 0]], mark: () => [{ on: "far hand", r: 11 }] },
    ],
    outro: { dur: 7, d: [[0, 0], [0.2, 0], [1.3, -1], [2, -1], [3.1, 0], [3.4, 0], [4.5, 1], [5.2, 1], [6.3, 0]] },
  },

  // ---------- Aufwärmen & Cool-down ----------
  "rudern": {
    title: "Rudern locker", lead: "Im Gesprächstempo: im Zug Beine, Körper, Arme, zurück in umgekehrter Folge.", view: rowing,
    intro: { dur: 4.4, d: reps(rep(0.5, 1.3, 0.1, 2.1)).map(([t, v]) => [t, 3 * v]) },
    cues: [
      { dur: 6.6, e: mistake(0.3, 0.7, 1.4, 0.7), wrong: [0.5, 2.5, "Die Arme ziehen vor den Beinen."], d: [[0, 0], [3.8, 0], [5.4, 3]], mark: (j, p, bad) => [{ on: bad ? "elbow" : "knee" }] },
      { dur: 4.6, d: [[0, 3], [0.7, 3], [3.8, 0]] },
      { dur: 6.2, err: "round", e: mistake(0.3, 0.8, 1.4, 0.8), wrong: [0.5, 2.6, roundBack], d: [[0, 0], [3.7, 0], [5.2, 3]] },
    ],
    outro: { dur: 6.8, d: [[0, 3], [0.1, 3], [2.1, 0], ...rep(2.2, 1.2, 0.1, 2).map(([t, v]) => [t, 3 * v])] },
  },
  "knie-zur-wand": {
    title: "Knie-zur-Wand", lead: "Das vordere Knie über die Zehen zur Wand schieben, die Ferse bleibt unten.", view: kneeToWall,
    intro: { dur: 3.8, d: reps(rep(0.4, 1.2, 0.4, 1.2)) },
    cues: [
      { dur: 6, d: [[0, 0], [0.2, 0], [1.1, 1]], err: "heel", e: mistake(0.4, 0.8, 1.4, 0.8), wrong: [0.6, 2.7, "Die Ferse hebt ab."], mark: () => [{ on: "ankle" }] },
      { dur: 4.4, d: [[0, 1], [0.3, 1], [1.4, 0], [1.6, 0], [2.8, 1]] },
      { dur: 4.8, err: "far", e: [[0, 0], [0.8, 0], [1.7, 1], [4, 1], [4.7, 0]], mark: () => [{ on: [187, 203], r: 10 }] },
    ],
    outro: { dur: 6.4, d: [[0, 1], [0.3, 1], [1.5, 0], ...rep(1.8, 1.2, 0.5, 1.2)] },
  },
  "hueftwechsel": {
    title: "90/90-Hüftwechsel", lead: "Im Sitzen beide Knie langsam von Seite zu Seite kippen.", view: hipSwitch,
    intro: { dur: 4.2, d: [[0, 0], [0.4, 0], [1.9, 1], [2.3, 1], [3.9, 0]] },
    cues: [
      { dur: 5.8, e: mistake(0.3, 0.8, 1.4, 0.8), wrong: [0.5, 2.6, "Der Oberkörper sackt ein."], // the trunk would hide a ring
        mark: (j, p, bad) => [{ arrow: plus(j.head, 0, bad ? -44 : -21), angle: bad ? 270 : 90 }] },
      { dur: 5.6, d: [[0, 0], [0.3, 0], [1.7, 1], [2.1, 1], [4.9, -1]], mark: both("far knee", "knee") },
      { dur: 4.4, d: [[0, -1], [0.4, -1], [2, 0]], mark: both("far foot", "foot", { r: 11 }) },
    ],
    outro: { dur: 7, d: [[0, 0], [0.2, 0], [1.6, 1], [1.9, 1], [4.5, -1], [4.8, -1], [6.2, 0]] },
  },
  "worlds-greatest-stretch": {
    title: "World's Greatest Stretch", lead: "Tiefer Ausfallschritt, dann einen Arm zur Decke aufdrehen.", view: lungeTurn,
    intro: { dur: 4.4, d: reps(rep(0.5, 1.4, 0.5, 1.4)) },
    cues: [
      { dur: 3.8 },
      { dur: 6, e: mistake(0.3, 0.8, 1.4, 0.8), wrong: [0.5, 2.6, "Das hintere Knie sackt ab."] },
      { dur: 5, d: [[0, 0], [0.5, 0], [2.2, 1]] },
    ],
    outro: { dur: 6.8, d: [[0, 1], [0.4, 1], [1.8, 0], ...rep(2.2, 1.4, 0.7, 1.4)] },
  },
  "katze-kuh": {
    title: "Katze-Kuh + Rotation", lead: "Im Vierfüßlerstand den Rücken rund und hohl machen, dann aufdrehen.", view: catCow, dx: 4,
    intro: { dur: 4.4, d: [[0, 0], [0.4, 0], [1.6, 1], [1.9, 1], [3.6, -1]] },
    cues: [
      { dur: 5, d: [[0, -1], [0.4, -1], [2.2, 1], [2.6, 1], [4.4, -1]], beside: 21, mark: () => [{ line: ["hip", "neck"] }] },
      { dur: 4, d: [[0, -1], [0.3, -1], [1.4, 0]] },
      { dur: 3.8 },
      { dur: 5.8, view: thoracicTurn, d: reps(rep(0.5, 1.5, 0.6, 1.5)), mark: () => [{ on: "elbow", r: 11 }, { on: "hip" }] },
    ],
    outro: { dur: 7, d: [[0, 0], [0.2, 0], [1.4, 1], [1.7, 1], [3.5, -1], [3.8, -1], [5.6, 1], [5.8, 1], [6.8, 0]] },
  },
  "glute-bridge": {
    title: "Glute Bridge", lead: "In Rückenlage die Hüfte heben und oben das Gesäß fest anspannen.", view: bridge(false),
    intro: { dur: 3.8, d: reps(rep(0.4, 1, 0.7, 1.1)) },
    cues: [
      { dur: 4 },
      { dur: 6.6, d: [[0, 0], [0.2, 0], [1.2, 1]], e: mistake(0.8, 0.8, 1.4, 0.9), wrong: [1, 3.1, "Hohlkreuz: der untere Rücken hebt."], mark: (j, p, bad) => [{ line: bad ? ["shoulder", "hip"] : ["shoulder", "hip", "knee"] }] },
      { dur: 4.4, d: [[0, 1], [0.5, 1], [1.6, 0], [1.9, 0], [3, 1]] },
    ],
    outro: { dur: 6.4, d: [[0, 1], [0.6, 1], [1.7, 0], ...rep(2, 1, 1, 1.1)] },
  },
  "hueftbeuger-stretch": {
    title: "Hüftbeuger-Stretch", lead: "Halb kniend das Gesäß anspannen und die Hüfte leicht nach vorn schieben.", view: hipFlexor,
    intro: { dur: 3.8, d: [[0, 0], [0.6, 0], [2.2, 1]] },
    cues: [
      { dur: 6.4, err: "arch", e: mistake(0.3, 0.9, 1.4, 0.9), wrong: [0.5, 2.7, "Hohlkreuz statt aufgerichtetem Becken."], beside: 24, mark: backOr("hip") },
      { dur: 6, err: "lean", e: mistake(0.3, 0.8, 1.4, 0.9), wrong: [0.5, 2.6, "Der Oberkörper kippt nach vorn."], beside: 28 },
      { dur: 4 },
    ],
    outro: { dur: 6, d: [[0, 1], [0.3, 1], [1.5, 0], [1.9, 0], [3.4, 1]] },
  },
  "bws-rolle": {
    title: "BWS über die Rolle", lead: "Die Rolle liegt unter dem oberen Rücken, langsam darüber strecken.", view: roller,
    intro: { dur: 4.2, d: reps(rep(0.4, 1.4, 0.5, 1.4)) },
    cues: [
      { dur: 6, err: "low", e: mistake(0.3, 0.8, 1.4, 0.9), wrong: [0.5, 2.6, "Die Rolle liegt unter der Lendenwirbelsäule."], mark: (j, { e }) => [{ on: [94 + 22 * e, 190], r: 17 }] },
      { dur: 5.4, d: [[0, 0], [0.4, 0], [1.8, 1], [3.6, 1], [5, 0]], mark: () => [{ on: "back" }] },
      { dur: 4.8, d: [[0, 0], [0.5, 0], [2.2, 1]], mark: () => [{ on: "head", r: 17 }] },
      { dur: 6, err: "hip", e: mistake(0.3, 0.8, 1.4, 0.9), wrong: [0.5, 2.6, "Das Gesäß hebt ab."] },
    ],
    outro: { dur: 6.4, d: [[0, 1], [0.3, 1], [1.7, 0], ...rep(2, 1.4, 0.8, 1.4)] },
  },
  "wadenstretch": {
    title: "Wadenstretch", lead: "Mit den Händen an der Wand, das hintere Bein lang, die Ferse bleibt unten.", view: calfStretch,
    intro: { dur: 3.8, d: [[0, 0], [0.6, 0], [2.2, 1]] },
    cues: [
      { dur: 6, err: "heel", e: mistake(0.3, 0.8, 1.4, 0.8), wrong: [0.5, 2.6, "Die Ferse hebt ab."], mark: () => [{ on: "ankle" }] },
      { dur: 5.4, err: "bent", e: [[0, 0], [1.6, 0], [2.8, 1], [4.4, 1], [5.3, 0]] },
      { dur: 4.8, d: [[0, 1], [0.4, 1], [1.6, 0], [1.9, 0], [3.4, 1]], beside: -19 },
    ],
    outro: { dur: 6, d: [[0, 1], [0.3, 1], [1.6, 0], [2, 0], [3.6, 1]] },
  },
  "atmung": {
    title: "90/90-Atmung", lead: "Auf dem Rücken, Füße an der Wand: ruhig in den Bauch atmen, lang aus.", view: breathing,
    intro: { dur: 4.6, d: reps(rep(0.4, 1.5, 0.2, 2.2)) },
    cues: [
      { dur: 4 },
      { dur: 5.6, d: reps(rep(0.4, 1.4, 0.2, 3)) },
      { dur: 7.6, d: [[0, 0], [0.3, 0], [1.5, 1], [2.3, 1], [3.3, 0], [3.9, 0], [5.4, 1], [7.4, 0]], e: [[0, 1], [3.3, 1], [3.6, 0]], wrong: [0.5, 3.1, "Nur die Brust hebt sich."], mark: (j, p, bad) => (bad ? [{ on: [72, 182] }] : [{ on: "hand", r: 11 }, { arrow: plus(j.hand, 0, -16), angle: 90, o: p.d }]) },
    ],
    outro: { dur: 7, d: reps(rep(0.3, 1.5, 0.2, 2.6)) },
  },

  // ---------- Weitere Übungen ----------
  "reverse-lunge": {
    title: "Reverse Lunge", lead: "Einen großen Schritt zurück, senkrecht absenken, das vordere Bein drückt dich hoch.", view: reverseLunge,
    intro: { dur: 3.8, d: reps(rep(0.4, 1.4, 0.2, 1.2)) },
    cues: [
      { dur: 4.6, d: [[0, 0], [0.5, 0], [2.1, 1]] },
      { dur: 6.4, view: lungeFront, label: FRONT, e: mistake(0.5, 0.8, 1.3, 0.9), wrong: [0.7, 2.8, "Das Knie fällt nach innen."], mark: kneeArrow },
      { dur: 4.6, d: [[0, 1], [0.3, 1], [1.5, 0], [1.8, 0], [3.3, 1]] },
      { dur: 4.6, d: [[0, 1], [1.6, 1], [2.9, 0]] },
    ],
    outro: { dur: 6.6, d: reps(rep(0.2, 1.4, 0.2, 1.2), rep(3.3, 1.4, 0.2, 1.2)) },
  },
  "seitausfallschritt": {
    title: "Seitausfallschritt", lead: "Weit zur Seite treten, Hüfte nach hinten setzen, das andere Bein bleibt lang.", view: sideLunge,
    intro: { dur: 3.8, d: reps(rep(0.4, 1.3, 0.2, 1.2)) },
    cues: [
      { dur: 4.4, d: [[0, 0], [0.4, 0], [1.9, 1]] },
      { dur: 6.2, e: mistake(0.4, 0.8, 1.4, 0.9), wrong: [0.6, 2.8, "Das Knie fällt nach innen."], mark: kneeArrow },
      { dur: 4.6, d: [[0, 1], [0.3, 1], [1.5, 0], [1.8, 0], [3.3, 1]] },
      { dur: 4 },
    ],
    outro: { dur: 6.6, d: [[0, 1], [0.2, 1], [1.5, 0], ...rep(1.9, 1.4, 0.2, 1.3)] },
  },
  "beinbeuger-handtuch": {
    title: "Beinbeuger am Handtuch", lead: "Hüfte hoch, Fersen auf dem Handtuch: die Beine langsam strecken und zurückziehen.", view: slidingCurl,
    intro: { dur: 4.6, d: reps(rep(0.4, 2, 0.2, 1.4)) },
    cues: [
      { dur: 6.4, d: [[0, 0], [0.2, 0], [1.6, 0.55]], e: mistake(0.6, 1, 1.4, 0.9), wrong: [0.8, 3.2, "Die Hüfte sinkt ab."], mark: (j, p, bad) => [{ line: bad ? ["shoulder", "hip"] : ["shoulder", "hip", "knee"] }] },
      { dur: 5, d: [[0, 0.55], [0.2, 0.55], [1, 0], [1.3, 0], [4.3, 1]] },
      { dur: 6.4, d: [[0, 1], [2, 1], [3.4, 0], [6, 0]], e: [[0, 0], [0.4, 0], [1.2, 1], [3.6, 1], [4.8, 0]] },
    ],
    outro: { dur: 6.8, d: reps(rep(0.3, 3, 0.2, 1.8)) },
  },
  "pallof-press": {
    title: "Pallof Press", lead: "Das Band zieht zur Seite: Hände gerade nach vorn drücken, der Rumpf dreht nicht mit.", view: pallofAbove,
    intro: { dur: 4.2, label: ABOVE, noFloor: true, d: reps(rep(0.4, 1.1, 0.8, 1.2)) },
    cues: [
      { dur: 4.4, view: pallofFront, label: FRONT, mark: () => [{ on: [26, 74], r: 12 }] },
      { dur: 3.8, view: pallofFront, label: FRONT },
      { dur: 5, label: ABOVE, noFloor: true, d: [[0, 0], [0.5, 0], [1.7, 1], [3.5, 1], [4.7, 0]], mark: (j, p) => [{ on: pallofPoints(p).hands, r: 13 }] },
      { dur: 6.6, label: ABOVE, noFloor: true, d: [[0, 0], [0.2, 0], [1.2, 1]], e: mistake(0.7, 0.9, 1.4, 0.9), wrong: [0.9, 3.2, "Der Oberkörper dreht zum Band."], beside: 0,
        mark: (j, p) => { const { shoulder } = pallofPoints(p); return [{ line: [shoulder(-1.5), shoulder(1.5)] }]; } },
    ],
    outro: { dur: 6.6, label: ABOVE, noFloor: true, d: [[0, 1], [0.3, 1], [1.5, 0], ...rep(2, 1.1, 1.2, 1.2)] },
  },
  "squat-jump-landung": {
    title: "Squat Jump mit Landung", lead: "Hoch abspringen, leise in der halben Hocke landen und 2 Sekunden stehen bleiben.", view: squatJump, scale: 0.8,
    intro: { dur: 4.4, d: [[0, 0], ...jump(0.4, 0)] },
    loop: { dur: 5.4, d: [[0, 0], ...jump(0.4, 0), [4.2, 5], [5.1, 6]] },
    cues: [
      { dur: 8.4, d: [[0, 5], [0.2, 5], [1, 6], ...jump(1.1, 6, true), [3.9, 11], [4.6, 12], ...jump(4.7, 12)], e: [[0, 0], [2, 0], [2.2, 1], [5.6, 1], [5.8, 0]], wrong: [2.4, 4.5, "Mit steifen Beinen gelandet."], mark: () => [{ on: "foot" }] },
      { dur: 6.2, view: landFront, label: FRONT, e: mistake(0.5, 0.7, 1.4, 1), wrong: [0.7, 2.9, "Die Knie fallen nach innen."], mark: kneeArrows },
      { dur: 4.4 },
      { dur: 4 },
    ],
    outro: { dur: 6.6, d: [[0, 17], [0.3, 17], [1.2, 18], ...jump(1.6, 18)] },
  },
  "band-pull-apart": {
    title: "Band Pull-Apart", lead: "Arme auf Schulterhöhe nach vorn, das Band bis zur Brust auseinanderziehen.", view: pullApart, scale: 0.9,
    intro: { dur: 4, d: reps(rep(0.4, 1.1, 0.6, 1.4)) },
    cues: [
      { dur: 4 },
      { dur: 4.8, d: [[0, 0], [0.4, 0], [1.6, 1]], mark: both("far hand", "hand", { r: 11 }) },
      { dur: 6, e: mistake(0.3, 0.8, 1.4, 0.9), wrong: [0.5, 2.6, "Die Schultern ziehen zu den Ohren."], mark: both("far shoulder", "shoulder", { r: 12 }) },
      { dur: 4.6, d: [[0, 1], [0.4, 1], [2.8, 0]] },
    ],
    outro: { dur: 6.8, d: reps(rep(0.2, 1.1, 0.7, 1.4), rep(3.5, 1.1, 0.7, 1.4)) },
  },
  "aussenrotation-band": {
    title: "Außenrotation mit Band", lead: "Der Ellbogen bleibt am Körper, nur der Unterarm dreht gegen das Band nach außen.", view: rotateOut, scale: 0.9,
    intro: { dur: 4, d: reps(rep(0.4, 1.1, 0.5, 1.5)) },
    cues: [
      { dur: 4, mark: () => [{ on: [26, 88], r: 12 }] },
      { dur: 6.4, d: [[0, 0], [0.2, 0], [1.2, 1]], e: mistake(0.6, 0.9, 1.4, 0.9), wrong: [0.8, 3.1, "Der Ellbogen wandert vom Körper weg."] },
      { dur: 5.2, d: [[0, 1], [0.4, 1], [2.6, 0], [2.9, 0], [4, 1]] },
      { dur: 3.8 },
    ],
    outro: { dur: 6.8, d: [[0, 1], [0.2, 1], [2, 0], ...rep(2.4, 1.1, 0.7, 1.8)] },
  },
  "tibialis-wand": {
    title: "Tibialis-Heben", lead: "Mit dem Rücken an der Wand die Zehen hochziehen, die Fersen bleiben unten.", view: toeRaise, scale: 0.92, dx: 14,
    intro: { dur: 4, d: reps(rep(0.4, 0.7, 0.9, 1.3)) },
    cues: [
      { dur: 4.6, err: "near", e: [[0, 0], [0.8, 0], [2, 1], [3.4, 1], [4.4, 0]], mark: () => [{ on: "ankle" }] },
      { dur: 5, d: [[0, 0], [0.5, 0], [1.3, 1], [2.6, 1], [4.4, 0]], mark: () => [{ on: "toes", r: 11 }] },
      { dur: 6, d: [[0, 0], [0.2, 0], [0.9, 1]], e: mistake(0.4, 0.8, 1.4, 0.8), wrong: [0.6, 2.6, "Die Knie beugen sich."] },
    ],
    outro: { dur: 6.6, d: [[0, 1], [0.4, 1], [1.7, 0], ...rep(2.1, 0.7, 1, 1.4)] },
  },
  "hueftabduktion-seitlage": {
    title: "Hüftabduktion in Seitlage", lead: "Auf der Seite liegen und das obere Bein langsam gestreckt anheben.", view: sideLegRaise, scale: 0.94,
    intro: { dur: 4.2, d: reps(rep(0.4, 1.1, 0.7, 1.5)) },
    cues: [
      { dur: 6.6, d: [[0, 0], [0.2, 0], [1.2, 1]], e: mistake(0.8, 0.8, 1.4, 0.9), wrong: [1, 3.1, "Zu hoch: das Becken kippt mit."] },
      { dur: 4.8, d: [[0, 1], [0.4, 1], [2.2, 0], [2.5, 0], [3.7, 1]], beside: 0, mark: () => [{ line: ["hip", "ankle"] }] },
      { dur: 4.4, d: [[0, 1], [1.6, 1], [3.2, 0]], mark: () => [{ on: "foot", r: 12 }] },
    ],
    outro: { dur: 7, d: reps(rep(0.2, 1.1, 0.8, 1.4), rep(3.6, 1.1, 0.8, 1.4)) },
  },
  "dead-hang": {
    title: "Dead Hang", lead: "Mit langen Armen an der Stange hängen, die Schultern bleiben leicht aktiv.", view: deadHang, scale: 0.8,
    intro: { dur: 4, d: [[0, 0], [0.8, 0], [2.2, 1]] },
    cues: [
      { dur: 3.8, mark: both("far hand", "hand", { r: 11 }) },
      { dur: 6.2, e: mistake(0.3, 1, 1.4, 1), wrong: [0.5, 2.9, "Der Körper sackt in die Schultern."], mark: (j, p, bad) => ["far shoulder", "shoulder"].map((on) => (bad ? { on } : { on, push: -90 })) },
      { dur: 3.8 },
      { dur: 4.6, d: [[0, 1], [0.6, 1], [2, 0]], mark: () => [{ on: [152, BAR + 199], r: 11 }] },
    ],
    outro: { dur: 6.4, d: [[0, 0], [0.4, 0], [1.8, 1], [6.4, 1]] },
  },
  "farmers-walk": {
    title: "Farmer’s Walk", lead: "In jeder Hand ein schweres Gewicht, aufrecht und mit kurzen Schritten gehen.", view: farmerSide, scale: 0.95, walks: 0.95,
    intro: { dur: 3.4 },
    cues: [
      { dur: 7.4, view: lift("two"), d: [[0, 1], [4.6, 1], [6, 0]], e: [[0, 1], [2, 1], [3, 0]], wrong: [0.4, 2.3, "Mit rundem Rücken aufheben."], mark: (j, p, bad) => [bad ? { line: ["hip", "neck"] } : { on: "hand", r: 11 }] },
      { dur: 6, view: farmerFront, label: FRONT, e: mistake(0.4, 0.8, 1.4, 0.9), wrong: [0.6, 2.7, "Die Schultern ziehen zu den Ohren."], mark: both("far shoulder", "shoulder", { r: 12 }) },
      { dur: 4 },
      { dur: 4 },
    ],
    outro: { dur: 5.6 },
  },
  "adduktoren-rockback": {
    title: "Adduktoren-Rockback", lead: "Auf allen vieren ein Bein zur Seite strecken und die Hüfte nach hinten schieben.", view: rockBack,
    intro: { dur: 4.2, d: reps(rep(0.4, 1.4, 0.5, 1.4)) },
    cues: [
      { dur: 4.4, view: rockBehind, label: BEHIND, mark: () => [{ on: "ankle" }] },
      { dur: 6, d: [[0, 0], [0.2, 0], [1.6, 1]], e: mistake(0.6, 1, 1.3, 0.9), wrong: [0.8, 3, roundBack] },
      { dur: 5, d: [[0, 1], [0.3, 1], [1.5, 0], [1.8, 0], [3.3, 1]] },
    ],
    outro: { dur: 7, d: [[0, 1], [0.5, 1], [1.9, 0], ...rep(2.2, 1.4, 1, 1.4)] },
  },
  "nordic-curl": {
    title: "Nordic Curl", lead: "Die Füße sind fest verankert: gestreckt nach vorn sinken und so lange wie möglich bremsen.", view: nordic,
    intro: { dur: 5.4, d: [[0, 0], [0.5, 0], [4, 1], [5.4, 1]] },
    cues: [
      { dur: 4.4, d: [[0, 1], [0.3, 1], [1.8, 0]] },
      { dur: 6.4, d: [[0, 0], [0.2, 0], [1.4, 0.35]], e: mistake(0.6, 0.9, 1.4, 0.9), wrong: [0.8, 3.1, "Die Hüfte knickt ein."], beside: 0, mark: () => [{ line: ["knee", "hip", "neck"] }] },
      { dur: 5.4, d: [[0, 0.35], [0.2, 0.35], [1, 0], [1.3, 0], [5, 0.8]] },
      { dur: 4.6, d: [[0, 0.8], [0.9, 1], [2.2, 1], [3.8, 0]] },
    ],
    outro: { dur: 7, d: [[0, 0], [0.3, 0], [4, 1], [4.8, 1], [6.4, 0]] },
  },
  "turkish-get-up": {
    title: "Turkish Get-up", lead: "Vom Liegen bis zum Stehen, die Kettlebell bleibt die ganze Zeit über der Schulter.", view: getUp, scale: 0.72,
    intro: { dur: 7.4, view: (p) => getUp(p), d: [[0, 0], [0.5, 0], [1.4, 1], [2.2, 2], [3, 3], [4, 4], [5, 5], [6.2, 6], [7.4, 6]] },
    loop: { dur: 14.4, d: [[0, 0], [0.5, 0], [1.4, 1], [2.2, 2], [3, 3], [4, 4], [5, 5], [6.2, 6], [7.2, 6], [8.5, 5], [9.7, 4], [10.8, 3], [11.8, 2], [12.8, 1], [13.9, 0]] },
    cues: [
      { dur: 5.8, view: getUpStart, d: [[0, 0], [1.6, 0], [3.2, 1], [4, 2]], mark: (j, { d }) => [{ on: "hand", r: 11 }, { on: "knee", o: Math.max(0, d - 1) }] },
      { dur: 4.6, d: [[0, 0]] },
      { dur: 5.2, d: [[0, 0], [0.6, 0], [1.9, 1], [2.6, 1], [3.8, 2]], mark: (j, { d }) => [{ on: "far elbow", r: 11, o: Math.max(0, 1 - Math.max(0, d - 1) * 2) }, { on: "far hand", r: 11, o: Math.max(0, d - 1.4) * 1.67 }] },
      { dur: 5.6, d: [[0, 2], [0.5, 2], [1.7, 3], [2.4, 3], [4.2, 4]] },
      { dur: 5.6, d: [[0, 4], [0.4, 4], [2, 5], [2.8, 5], [4.4, 6]] },
    ],
    outro: { dur: 8.4, d: [[0, 6], [0.4, 6], [1.7, 5], [2.9, 4], [4, 3], [5, 2], [6, 1], [7.1, 0]] },
  },
  "kh-snatch": {
    title: "KH-Snatch", lead: "Eine Hantel in einem Zug vom Boden über den Kopf, die Kraft kommt aus der Hüfte.", view: snatch, scale: 0.8,
    intro: { dur: 5.2, d: [[0, 0], [0.5, 0], [1.4, 3], [1.9, 4], [2.6, 4], [3.4, 5], [3.7, 5], [4.9, 7]] },
    cues: [
      { dur: 4, mark: () => [{ on: "hand", r: 15 }] },
      { dur: 6, e: mistake(0.3, 0.9, 1.4, 0.9), wrong: [0.5, 2.7, roundBack] },
      { dur: 5, d: [[0, 7], [0.5, 7], [1.4, 10], [1.9, 11], [2.5, 11], [3.2, 12], [3.4, 12], [4.6, 14]] },
      { dur: 7.6, err: "lean", d: [[0, 14], [0.2, 14], [1.1, 17], [1.6, 18]], e: mistake(1.7, 0.8, 1.4, 0.9), wrong: [1.9, 4, "Oben nach hinten gelehnt."], mark: (j, p, bad) => [bad ? { line: ["hip", "neck"] } : { on: "hand", r: 15 }] },
      { dur: 4.4, d: [[0, 18], [0.6, 18], [1.5, 19], [2.1, 19], [3.5, 21]], mark: () => [{ on: "hand", r: 15 }] },
    ],
    outro: { dur: 9.4, d: [[0, 21], [0.3, 21], [1.2, 24], [1.7, 25], [2.3, 25], [3.1, 26], [3.3, 26], [4.5, 28], [4.9, 28], [5.8, 31], [6.3, 32], [6.9, 32], [7.7, 33], [7.9, 33], [9.1, 35]] },
  },
  "gorilla-row": {
    title: "Gorilla Row", lead: "Vorgebeugt über zwei Hanteln am Boden: eine zur Hüfte ziehen, die andere bleibt stehen.", view: gorillaRow,
    intro: { dur: 5.8, d: [[0, 0], [0.4, 0], [1.2, 1], [1.6, 1], [2.7, 0], [2.9, 0], [3.7, -1], [4.1, -1], [5.2, 0]] },
    cues: [
      { dur: 4 },
      { dur: 6, e: mistake(0.3, 0.9, 1.4, 0.9), wrong: [0.5, 2.7, roundBack] },
      { dur: 4.4, d: reps(rep(0.4, 0.9, 1, 1.3)) },
      { dur: 6.6, d: [[0, 0], [0.2, 0], [1, 1]], err: "high", e: mistake(0.6, 0.8, 1.4, 0.9), wrong: [0.8, 3, "Zu hoch gezogen, die Brust dreht auf."], mark: (j, p, bad) => [{ on: bad ? "elbow" : "shoulder", r: 11 }] },
      { dur: 5.8, d: [[0, 1], [0.3, 1], [1.4, 0], [1.6, 0], [2.5, -1], [3, -1], [4.1, 0]], mark: (j, { d }) => [{ on: d < 0 ? "hand" : "far hand", r: 13, o: Math.min(1, Math.abs(d) * 2) }] },
    ],
    outro: { dur: 6.2, d: [[0, 0], [0.4, 0], [1.2, 1], [1.6, 1], [2.7, 0], [2.9, 0], [3.7, -1], [4.1, -1], [5.2, 0]] },
  },
  "arnold-press": {
    title: "Arnold Press", lead: "Mit den Handflächen zu dir beginnen und beim Drücken nach vorn aufdrehen.", view: arnold, scale: 0.8,
    intro: { dur: 4.2, d: reps(rep(0.5, 1.3, 0.3, 1.5)) },
    cues: [
      { dur: 4, mark: both("far hand", "hand", { r: 17 }) },
      { dur: 5.2, d: reps(rep(0.5, 1.7, 0.4, 1.7)), mark: both("far elbow", "elbow", { r: 11 }) },
      { dur: 6.2, view: pressSide, label: SIDE, e: mistake(0.4, 0.9, 1.4, 0.9), wrong: [0.6, 2.8, "Der Körper weicht ins Hohlkreuz aus."], mark: () => [{ line: ["hip", "neck"] }] },
      { dur: 5, d: [[0, 0], [0.2, 0], [1.4, 1], [1.8, 1], [4.2, 0]], mark: both("far hand", "hand", { r: 17 }) },
    ],
    outro: { dur: 6.8, d: reps(rep(0.2, 1.3, 0.3, 1.5), rep(3.5, 1.3, 0.3, 1.5)) },
  },
  "holzhacker": {
    title: "Holzhacker", lead: "Eine Hantel mit beiden Händen von der Hüfte schräg über die andere Schulter führen.", view: chop, scale: 0.8,
    intro: { dur: 4, d: reps(rep(0.5, 1, 0.3, 1.6)) },
    cues: [
      { dur: 4, mark: () => [{ on: "hand", r: 17 }] },
      { dur: 6.8, d: [[0, 0], [0.2, 0], [1.2, 1]], e: mistake(0.6, 0.8, 1.6, 0.9), wrong: [0.9, 3.2, "Der Fuß bleibt stehen, das Knie verdreht sich."], mark: (j, p, bad) => [bad ? { on: "far knee", r: 16 } : { on: "far foot" }] },
      { dur: 5, d: [[0, 1], [0.4, 1], [1.9, 0], [2.2, 0], [3.3, 1]], mark: (j) => [{ line: ["far shoulder", "shoulder"], extend: 14 }], beside: 0 },
      { dur: 4.6, d: [[0, 1], [0.5, 1], [2.9, 0]], mark: () => [{ on: "hand", r: 17 }] },
    ],
    outro: { dur: 7, d: reps(rep(0.2, 1, 0.4, 1.7), rep(3.6, 1, 0.4, 1.7)) },
  },
  // ---------- Tier-Zirkel ----------
  "handgelenk-vorbereitung": {
    title: "Handgelenke", lead: "Im Vierfüßlerstand langsam vor- und zurückwippen: Finger nach vorn, nach hinten, auf den Fäusten, dann die Handballen heben.", view: wristRock,
    intro: { dur: 4.6, d: reps(rep(0.4, 1.7, 0.2, 1.7)) },
    cues: [
      { dur: 4, mark: () => [{ on: [157, 202], r: 11 }] },
      { dur: 5.2, d: reps(rep(0.3, 2, 0.3, 2)) },
      { dur: 5.2, view: wristRock, err: "back", d: [[0, 0.75], [2.2, 0.1], [4.6, 0.75]], mark: () => [{ on: [143, 202], r: 11 }] },
      { dur: 5, view: wristRock, err: "lift", d: [[0, 0.5]], e: reps(rep(0.4, 0.7, 0.4, 0.8), rep(2.6, 0.7, 0.4, 0.8)), mark: () => [{ on: "hand", r: 11 }] },
    ],
    outro: { dur: 6, d: reps(rep(0.4, 2, 0.3, 2)) },
  },
  "kraehe": {
    title: "Krähe", lead: "Knie auf die Oberarme, Gewicht nach vorn, bis die Füße leicht werden und abheben.", view: crow,
    intro: { dur: 5, d: [[0, 0], [0.5, 0], [1.8, 1], [2.8, 2], [5, 2]] },
    loop: { dur: 6.4, d: [[0, 0], [0.5, 0], [1.8, 1], [2.8, 2], [4.2, 2], [5, 1], [6, 0]] },
    cues: [
      { dur: 3.8, mark: () => [{ on: [148, 202], r: 11 }] },
      { dur: 5, d: [[0, 2], [0.4, 2], [1.4, 1], [2.4, 0], [5, 0]] },
      { dur: 5.4, d: [[0, 0], [0.6, 0], [2.2, 1], [2.8, 1], [3.8, 2]], mark: () => [{ on: "ankle" }] },
      { dur: 6, e: mistake(0.3, 0.8, 1.4, 0.8), wrong: [0.5, 2.6, "Blick zwischen die Hände: du kippst."], mark: () => [{ on: "head", r: 17 }] },
      { dur: 3.8 },
    ],
    outro: { dur: 6.4, d: [[0, 2], [1.4, 2], [2.4, 1], [3.6, 0]] },
  },
  "wand-pike-liegestuetz": {
    title: "Wand-Pike-Liegestütz", lead: "Füße an der Wand, Körper wie ein L, den Kopf vor die Hände senken und hochdrücken.", view: wallPike,
    intro: { dur: 4, d: reps(rep(0.4, 1.5, 0.2, 1.2)) },
    cues: [
      { dur: 3.8 },
      { dur: 6, e: mistake(0.3, 0.9, 1.4, 0.9), wrong: [0.5, 2.7, "Die Hüfte sinkt zur Wand ab."] },
      { dur: 4.6, d: [[0, 0], [0.4, 0], [2.2, 1]], mark: () => [{ on: "head", r: 17 }] },
      { dur: 6.2, view: pushUpAbove(15), label: ABOVE, noFloor: true, e: mistake(0.4, 0.8, 1.5, 0.9), wrong: [0.6, 2.8, "Die Ellbogen klappen seitlich weg."],
        mark: (j) => [{ arc: j["far shoulder"], to: j["far elbow"], side: -1 }, { arc: j.shoulder, to: j.elbow, side: 1 }] },
    ],
    outro: { dur: 6.6, d: [[0, 1], [0.2, 1], [1.4, 0], ...rep(1.9, 1.5, 0.2, 1.2)] },
  },
  "wandlauf": {
    title: "Wandlauf", lead: "Aus dem Liegestütz mit den Füßen die Wand hoch und mit den Händen zur Wand wandern.", view: wallWalk, scale: 0.8,
    intro: { dur: 6.4, d: [[0, 0], [0.5, 0], [5.4, 1, "even"], [6.4, 1]] },
    loop: { dur: 12.6, d: [[0, 0], [0.5, 0], [5.5, 1, "even"], [6.9, 1], [11.9, 0, "even"]] },
    cues: [
      { dur: 4, mark: () => [{ on: "hand", r: 11 }] },
      { dur: 6, e: mistake(0.3, 0.8, 1.4, 0.9), wrong: [0.5, 2.6, "Hohlkreuz wie eine Banane."], mark: (j, p, bad) => [{ line: bad ? ["hip", "neck"] : ["neck", "hip", "ankle"] }] },
      { dur: 4 },
      { dur: 10, d: [[0, 1], [0.4, 1], [4.8, 0, "even"], [5.2, 0], [9.6, 1, "even"]], mark: () => [{ on: "hand", r: 11 }, { on: "ankle", r: 11 }] },
    ],
    outro: { dur: 6.4, d: [[0, 1], [0.8, 1], [5.8, 0, "even"]] },
  },
  "spiderman-liegestuetz": {
    title: "Spiderman-Liegestütz", lead: "Beim Absenken ein Knie außen zum Ellbogen ziehen, beim nächsten Mal das andere.", view: spidermanAbove,
    intro: { dur: 4, label: ABOVE, noFloor: true, d: reps(rep(0.4, 1.4, 0.2, 1.3)) },
    loop: { dur: 7.2, d: [[0, 0], [0.4, 0], [1.8, 1], [2, 1], [3.3, 0], [3.8, 0], [5.2, -1], [5.4, -1], [6.7, 0]] },
    cues: [
      { dur: 5, label: ABOVE, noFloor: true, d: reps(rep(0.4, 1.4, 0.8, 1.4)) },
      { dur: 6.4, view: spiderman, label: SIDE, d: [[0, 0], [0.2, 0], [1.4, 1]], e: mistake(0.6, 0.9, 1.4, 0.9), wrong: [0.8, 3, "Die Hüfte kommt hoch."], mark: (j, p, bad) => [{ line: bad ? ["hip", "neck"] : ["neck", "hip", "far ankle"] }] },
      { dur: 6.2, view: pushUpAbove(), label: ABOVE, noFloor: true, e: mistake(0.4, 0.8, 1.5, 0.9), wrong: [0.6, 2.8, "Die Ellbogen stehen seitlich ab."],
        mark: (j) => [{ arc: j["far shoulder"], to: j["far elbow"], side: -1 }, { arc: j.shoulder, to: j.elbow, side: 1 }] },
      { dur: 5, view: spiderman, label: SIDE, d: reps(rep(0.4, 1.6, 0.5, 1.5)), mark: () => [{ on: "shoulder", push: -90 }] },
    ],
    outro: { dur: 7, label: ABOVE, noFloor: true, d: [[0, 0], [0.2, 0], [1.6, 1], [1.8, 1], [3.1, 0], [3.4, 0], [4.8, -1], [5, -1], [6.3, 0]] },
  },
  "archer-liegestuetz": {
    title: "Archer-Liegestütz", lead: "Hände weit, die Brust zu einer Hand absenken, der andere Arm wird lang.", view: archer,
    intro: { dur: 4, label: ABOVE, noFloor: true, d: reps(rep(0.4, 1.4, 0.2, 1.3)) },
    loop: { dur: 7.2, d: [[0, 0], [0.4, 0], [1.8, 1], [2, 1], [3.3, 0], [3.8, 0], [5.2, -1], [5.4, -1], [6.7, 0]] },
    cues: [
      { dur: 4, label: ABOVE, noFloor: true, mark: both("far hand", "hand", { r: 11 }) },
      { dur: 4.6, label: ABOVE, noFloor: true, d: [[0, 0], [0.4, 0], [2, 1]] },
      { dur: 6, label: ABOVE, noFloor: true, e: mistake(0.3, 0.8, 1.4, 0.8), wrong: [0.5, 2.6, "Beide Arme beugen sich."], mark: () => [{ on: "far elbow", r: 11 }] },
      { dur: 5.8, view: pushUp(false), label: SIDE, e: mistake(0.3, 0.8, 1.4, 0.8), wrong: [0.5, 2.6, "Die Hüfte hängt durch."] },
    ],
    outro: { dur: 7, label: ABOVE, noFloor: true, d: [[0, 1], [0.2, 1], [1.5, 0], [1.9, 0], [3.3, -1], [3.5, -1], [4.8, 0]] },
  },
  "krabben-reach": {
    title: "Krabben-Reach", lead: "Aus der Krabbe die Hüfte hochdrücken und einen Arm weit über den Kopf führen.", view: crabReach,
    intro: { dur: 4.6, d: reps(rep(0.4, 1.5, 0.7, 1.4)) },
    cues: [
      { dur: 4 },
      { dur: 6.4, d: [[0, 0], [0.2, 0], [1.5, 1]], e: mistake(0.7, 0.9, 1.4, 0.9), wrong: [0.9, 3.2, "Die Hüfte hängt unten."] },
      { dur: 4 },
      { dur: 5, d: [[0, 1], [0.3, 1], [1.6, 0], [1.9, 0], [3.4, 1]], mark: () => [{ on: "hand", r: 11 }] },
    ],
    outro: { dur: 6.8, d: [[0, 1], [0.6, 1], [2, 0], ...rep(2.4, 1.5, 0.9, 1.4)] },
  },
  "baerenstand": {
    title: "Bärenstand", lead: "Aus dem Vierfüßlerstand die Knie knapp vom Boden heben und halten.", view: bearHold,
    intro: { dur: 4, d: [[0, 0], [0.6, 0], [1.6, 1]] },
    cues: [
      { dur: 4.4, d: [[0, 1], [0.3, 1], [1.2, 0], [1.5, 0], [2.5, 1]] },
      { dur: 6, e: mistake(0.3, 0.8, 1.4, 0.9), wrong: [0.5, 2.6, "Die Hüfte steigt hoch."] },
      { dur: 4, mark: () => [{ on: "hand", r: 11 }] },
      { dur: 5.4, d: [[0, 1], [0.4, 1], [1.4, 2], [3.4, 2], [4.4, 1]], mark: () => [{ on: "far hand", r: 11 }] },
    ],
    outro: { dur: 6, d: [[0, 1], [0.3, 1], [1.2, 0], [1.6, 0], [2.6, 1]] },
  },
  "baerengang": {
    title: "Bärengang", lead: "Knie knapp über dem Boden, mit Gegenhand und Gegenfuß in kleinen Schritten krabbeln.", view: bearCrawl, walks: 0.7, stride: 43,
    intro: { dur: 4 },
    cues: [
      { dur: 4.6, mark: () => [{ on: "hand", r: 11 }, { on: "far ankle", r: 11 }] },
      { dur: 6, e: mistake(0.3, 0.8, 1.4, 0.9), wrong: [0.5, 2.6, "Die Hüfte steht hoch."] },
      { dur: 4 },
      { dur: 4 },
    ],
    outro: { dur: 6 },
  },
  "back-widow": {
    title: "Back Widow", lead: "Auf dem Rücken die Ellbogen in den Boden drücken, bis der obere Rücken abhebt.", view: backWidow,
    intro: { dur: 4.4, d: reps(rep(0.4, 1, 1, 1.3)) },
    cues: [
      { dur: 4, view: backWidowAbove, label: ABOVE, noFloor: true, mark: both("far elbow", "elbow", { r: 11 }) },
      { dur: 5, d: [[0, 0], [0.4, 0], [1.4, 1], [3.4, 1], [4.6, 0]] },
      { dur: 6.2, d: [[0, 0], [3.6, 0], [4.6, 1]], e: mistake(0.3, 0.8, 1.4, 0.9), wrong: [0.5, 2.6, "Die Hüfte drückt hoch wie in der Brücke."] },
      { dur: 4, mark: () => [{ on: "head", r: 17 }] },
    ],
    outro: { dur: 6.8, d: [[0, 1], [0.4, 1], [1.7, 0], ...rep(2.1, 1, 1.3, 1.3)] },
  },
  "bauchlage-schwimmer": {
    title: "Bauchlage-Schwimmer", lead: "Auf dem Bauch die schwebenden Arme in weitem Bogen von über dem Kopf bis zur Hüfte führen.", view: swimmer, scale: 0.94,
    intro: { dur: 5, label: ABOVE, noFloor: true, d: reps(rep(0.4, 1.9, 0.3, 1.9)) },
    cues: [
      { dur: 5.6, label: ABOVE, noFloor: true, d: reps(rep(0.4, 2.1, 0.4, 2.1)), mark: both("far hand", "hand", { r: 11 }) },
      { dur: 4, view: prone, label: SIDE, d: [[0, 0.75]], mark: () => [{ on: "hand", r: 11 }] },
      { dur: 6, view: prone, label: SIDE, err: "head", d: [[0, 0.75]], e: mistake(0.3, 0.8, 1.4, 0.8), wrong: [0.5, 2.6, "Der Kopf geht in den Nacken."], mark: () => [{ on: "head", r: 17 }] },
      { dur: 6, label: ABOVE, noFloor: true, e: mistake(0.3, 0.8, 1.4, 0.9), wrong: [0.5, 2.6, "Die Schultern ziehen zu den Ohren."], mark: both("far shoulder", "shoulder", { r: 12 }) },
    ],
    outro: { dur: 6.6, label: ABOVE, noFloor: true, d: reps(rep(0.3, 2.2, 0.4, 2.2)) },
  },
  "boden-leiter": {
    title: "Boden-Leiter", lead: "1 Hollow-Rock und 1 Hüftheben je Seite, dann 2 und 2, dann 3 und 3, bis die Zeit um ist.", view: hollowRock, scale: 0.9, dx: 6,
    intro: { dur: 4.4, d: [[0, 0], [0.2, 0], [0.9, 1], [2, -1], [3.1, 1], [3.9, 0]] },
    cues: [
      { dur: 6, e: mistake(0.3, 0.9, 1.4, 0.9), wrong: [0.5, 2.7, "Der untere Rücken hebt ab."], beside: 15 },
      { dur: 5, d: [[0, 0], [0.2, 0], [0.9, 1], [2, -1], [3.1, 1], [4.2, 0]] },
      { dur: 5.4, view: sidePlank, d: [[0, 1], [0.4, 1], [1.4, 0], [2.6, 1], [3.6, 0], [4.8, 1]], mark: () => [{ on: "hip" }] },
    ],
    outro: { dur: 6.4, d: [[0, 0], [0.2, 0], [0.9, 1], [2, -1], [3.1, 1], [4.2, -1], [5.3, 0]] },
  },
};
