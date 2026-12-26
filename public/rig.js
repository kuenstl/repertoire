// Drawing kit for the pictograms and the moving figure: one body with fixed limb lengths, plus equipment and arrows.
// Units: 240 × 240 canvas, y down, floor at y = 206. Angles in degrees, 0 = right, 90 = up.

export const FLOOR = 206;
const LEN = { torso: 60, neck: 27, thigh: 46, shin: 44, upper: 33, fore: 31 };
const n = (v) => String(Math.round(v * 10) / 10);
const P = ([x, y]) => `${n(x)} ${n(y)}`;
export const at = ([x, y], angle, dist) => [x + Math.cos((angle * Math.PI) / 180) * dist, y - Math.sin((angle * Math.PI) / 180) * dist];
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const TOWARDS = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] };

export const warnings = [];
let current = "";
/** Joints of the pose drawn last; the focus overlay attaches its markers to them. */
let joints = {};
/** Side view: how far the far limbs are from the near ones, and which of them a moving figure leaves out ({ arm, leg }, null for a still one). */
let gaps = {}, covered = null;

/** Middle joint of a two-part limb; `bend` says which way the joint points, "none" = straight limb (slightly foreshortened if the target is near). */
export function joint(from, to, a, b, bend) {
  const d = dist(from, to);
  if (d > a + b + 1.5) warnings.push(`${current}: limb ${Math.round(d)} long, can reach ${a + b}`);
  if (bend === "none") {
    if (d < (a + b) * 0.88) warnings.push(`${current}: straight limb squeezed to ${Math.round((100 * d) / (a + b))} %`);
    return [from[0] + ((to[0] - from[0]) * a) / (a + b), from[1] + ((to[1] - from[1]) * a) / (a + b)];
  }
  const along = d >= a + b ? (d * a) / (a + b) : (a * a - b * b + d * d) / (2 * d);
  // Close to full stretch the exact height would shoot up from 0, and the joint would snap; this lets it start gently (at most 2 units less).
  const exact = Math.sqrt(Math.max(0, a * a - along * along)) * (d >= a + b ? 0 : 1), h = exact ** 2 / Math.hypot(exact, 5);
  const ux = (to[0] - from[0]) / d, uy = (to[1] - from[1]) / d;
  const base = [from[0] + ux * along, from[1] + uy * along];
  const [tx, ty] = TOWARDS[bend];
  const s = -uy * tx + ux * ty >= 0 ? 1 : -1;
  return [base[0] - uy * h * s, base[1] + ux * h * s];
}

/**
 * Anatomy check for side views. Seen from the side, an elbow folds towards the front of the body and a knee towards the back.
 * Exempt: { forearm: true }, where the upper arm is not drawn, and { turned: true }, an arm turned out of the side plane.
 * face = 1: looking right when upright (also: on the back with the head left, face down with the head right); -1: mirrored.
 */
function checkBend(what, from, mid, to, sense) {
  const cross = (mid[0] - from[0]) * (to[1] - mid[1]) - (mid[1] - from[1]) * (to[0] - mid[0]);
  const angle = (Math.asin(Math.max(-1, Math.min(1, cross / (dist(from, mid) * dist(mid, to) || 1)))) * 180) / Math.PI;
  if (angle * sense > 8) warnings.push(`${current}: ${what} bends the wrong way (${Math.round(angle * sense)}°)`);
}

/**
 * Same for the foot: from pointed in line with the shin (0°) over standing (90°) to the knee pushed far over the toes (135°).
 * Anything else is a foot folded back along the shin. Kneeling or on the instep: foot: 200, toes away from the knee.
 */
function checkFoot(what, knee, ankle, toes, face) {
  const s = [ankle[0] - knee[0], ankle[1] - knee[1]], t = [toes[0] - ankle[0], toes[1] - ankle[1]];
  const angle = (-face * Math.atan2(s[0] * t[1] - s[1] * t[0], s[0] * t[0] + s[1] * t[1]) * 180) / Math.PI;
  if (angle < -30 || angle > 140) warnings.push(`${current}: ${what} is folded against the shin (${Math.round(angle)}°)`);
}

/** Rounded bar that tapers from radius r1 to r2. */
function capsule(a, b, r1, r2) {
  const d = dist(a, b) || 0.01, t = Math.atan2(b[1] - a[1], b[0] - a[0]), k = Math.acos(Math.max(-1, Math.min(1, (r1 - r2) / d)));
  const on = (c, r, w) => [c[0] + Math.cos(w) * r, c[1] + Math.sin(w) * r];
  return `M${P(on(a, r1, t + k))}A${r1} ${r1} 0 1 1 ${P(on(a, r1, t - k))}L${P(on(b, r2, t - k))}A${r2} ${r2} 0 0 1 ${P(on(b, r2, t + k))}Z`;
}
const shape = (cls, d) => `<path class="${cls}" d="${d}"/>`;

function limb(cls, from, to, { a, b, r, bend, mid, names }) {
  const m = mid ?? joint(from, to, a, b, bend);
  if (names) (joints[names[0]] = m), (joints[names[1]] = to);
  return shape(cls, capsule(from, m, r[0], r[1]) + capsule(m, to, r[1], r[2]));
}
/**
 * forearm: draw only elbow to hand, for a grip on the back where the upper arm lies hidden behind the forearm.
 * With it, or with inside: true, the hand holds the bar inside the plate (disc), so the plate hides it.
 * toViewer (with elbow): the forearm lies on the floor and points out of the picture, so only a short piece with the fist shows.
 */
function arm(cls, shoulder, o, pre) {
  if (o.forearm) {
    joints[pre + "elbow"] = o.elbow, joints[pre + "hand"] = o.hand;
    return shape(cls, capsule(o.elbow, o.hand, 6.5, 5.5));
  }
  if (o.toViewer) {
    const hand = [o.elbow[0] + 5, o.elbow[1] + 1];
    joints[pre + "elbow"] = o.elbow, joints[pre + "hand"] = hand;
    return shape(cls, capsule(shoulder, o.elbow, 7.5, 6) + capsule(o.elbow, hand, 6, 6.5));
  }
  return limb(cls, shoulder, o.hand, { names: [pre + "elbow", pre + "hand"], a: LEN.upper, b: LEN.fore, r: [7.5, 6, 5], bend: o.bend ?? "d", mid: o.elbow });
}
/**
 * toViewer: lying on the side, the foot points out of the picture; only its end shows, across the leg.
 * toes: 1 = standing on the ball of the foot, the toes bend and lie flat on the floor, pointing right; 0 = in line with the foot.
 * above: seen from above on somebody face down, the foot goes on in line with the shin and shows this much of its length.
 * front: 1 = the foot points at the viewer and a little outwards, so it looks short; 0 = seen from the side.
 */
export function leg(cls, hip, o, pre) {
  const f = o.foot ?? 0, front = o.front ?? 0, side = o.flip ? -1 : 1; // foot: angle of the sole, toes to the right unless flip
  const t = (dx, dy) => { const c = Math.cos((f * Math.PI) / 180), s = Math.sin((f * Math.PI) / 180); return [o.ankle[0] + side * (dx * c + dy * s), o.ankle[1] - dx * s + dy * c]; };
  joints[pre + "foot"] = t(7 - 5 * front, 4);
  const main = limb(cls, hip, o.ankle, { names: [pre + "knee", pre + "ankle"], a: LEN.thigh, b: LEN.shin, r: [9.5, 7.5, 5.5], bend: o.bend ?? "r", mid: o.knee });
  if (o.toViewer) {
    const [kx, ky] = joints[pre + "knee"], a = (Math.atan2(ky - o.ankle[1], o.ankle[0] - kx) * 180) / Math.PI, end = at(o.ankle, a, 2);
    joints[pre + "foot"] = end;
    return main.replace('"/>', capsule(at(end, a + 90, 3), at(end, a - 90, 3), 5.5, 5.5) + '"/>');
  }
  if (o.above) {
    const knee = joints[pre + "knee"], long = dist(knee, o.ankle), end = [0, 1].map((k) => o.ankle[k] + ((o.ankle[k] - knee[k]) * o.above) / long);
    joints[pre + "foot"] = joints[pre + "toes"] = end;
    return main.replace('"/>', capsule(o.ankle, end, 5.5, 5) + '"/>');
  }
  const toes = t(16 - 11 * front, 4 - front);
  joints[pre + "toes"] = toes;
  return main.replace('"/>', capsule(t(-3 + 1.5 * front, 3), toes, 5, 4 + front) + (o.toes ? capsule(toes, at(toes, f * (1 - o.toes), 8 * o.toes), 4, 3.5) : "") + '"/>');
}

/**
 * Side view. hip + torso angle place the body; near limbs are dark, far limbs paler.
 * bar = centre of the load: has to hang or rest in a vertical line over the middle of the feet, otherwise the figure would tip over.
 * disc = a barbell plate on the back or the hip, drawn behind the body so that the head stays visible, but in front of an arm that grips inside it.
 * A far limb that almost coincides with the near one is left out: it would only be a grey sliver. work: a far leg that carries the weight is as dark as the near one.
 * between = drawn behind the near arm, in front of the body (e.g. a barbell the hand holds).
 * curve bends the back upwards on the canvas (a trunk that leans or lies), bow towards the front of the body (a trunk that stands).
 */
export function side({ hip, torso, head, curve = 0, bow = 0, nearArm, farArm, nearLeg, farLeg, headOverArm = false, between = "", disc = "", face = 1, bar }) {
  const shoulder = at(hip, torso, LEN.torso);
  const headAt = at(shoulder, head ?? torso, LEN.neck);
  const centre = [(hip[0] + shoulder[0]) / 2, (hip[1] + shoulder[1]) / 2], bent = (k) => at(at(centre, 90, curve * k), torso - 90 * face, bow * k);
  const middle = bent(0.5);
  Object.assign(joints, { hip, shoulder, head: headAt, back: middle, neck: at(shoulder, head ?? torso, 13) });
  const body = curve || bow
    ? `<path class="spine" d="M${P(hip)}Q${P(bent(1))} ${P(shoulder)}"/>`
    : shape("ink", capsule(hip, shoulder, 10, 11.5));
  const headSvg = `<circle class="ink${headOverArm ? " halo" : ""}" cx="${n(headAt[0])}" cy="${n(headAt[1])}" r="13.5"/>`;
  const near = nearArm ? arm("ink halo", shoulder, nearArm, "") : "";
  const nearLimb = nearLeg ? leg("ink halo", hip, nearLeg, "") : "", farLimb = farLeg ? leg(farLeg.work ? "ink halo" : "far", hip, farLeg, "far ") : "", farther = farArm ? arm("far", shoulder, farArm, "far ") : "";
  const gap = (one, two, ...names) => (one && two && !one.toViewer === !two.toViewer ? Math.max(...names.map((k) => dist(joints[k], joints["far " + k]))) : Infinity);
  gaps = { arm: gap(nearArm, farArm, "elbow", "hand"), leg: gap(nearLeg, farLeg, "knee", "ankle") };
  const hidden = covered ?? { arm: gaps.arm < COVERED, leg: gaps.leg < COVERED };
  const inside = Boolean(nearArm?.forearm || nearArm?.inside), over = inside ? "" : near;
  const svgOut = (inside ? near : "") + disc + (hidden.arm ? "" : farther) + (hidden.leg ? "" : farLimb) + nearLimb
    + (headOverArm ? over + body + headSvg : body + headSvg + between + over) + (headOverArm ? between : "");
  for (const pre of ["", "far "]) {
    const a = pre ? farArm : nearArm, l = pre ? farLeg : nearLeg;
    if (a && !a.forearm && !a.turned) checkBend(`${pre}elbow`, shoulder, joints[pre + "elbow"], joints[pre + "hand"], face);
    if (l) (checkBend(`${pre}knee`, hip, joints[pre + "knee"], joints[pre + "ankle"], -face), l.toViewer || checkFoot(`${pre}foot`, joints[pre + "knee"], joints[pre + "ankle"], joints[pre + "toes"], face));
  }
  if (bar) {
    const feet = [nearLeg, farLeg].filter(Boolean).map((l) => l.ankle[0] + 6.5); // the sole reaches from heel -8 to toes +21 around the ankle
    const off = bar[0] - feet.reduce((a, b) => a + b, 0) / feet.length;
    if (Math.abs(off) > 5) warnings.push(`${current}: load is ${Math.round(off)} off the middle of the feet`);
  }
  return svgOut;
}

/**
 * Front view: neck and hip centre, limbs given left / right as seen (a leg may be left out); tilt turns the shoulder line (degrees, clockwise).
 * shrug lifts the shoulders towards the head; wide < 1 is a trunk turned to the side, which looks narrower. Standing on the floor, give the legs front: 1. Both legs then share one outline, so neither cuts into the other.
 */
export function front({ neck, hip, head = 90, tilt = 0, shrug = 0, wide = 1, leftArm, rightArm, leftLeg, rightLeg, armsBehind = false }) {
  const cos = Math.cos((tilt * Math.PI) / 180), sin = Math.sin((tilt * Math.PI) / 180);
  const by = (dx, dy) => [neck[0] + dx * cos - dy * sin, neck[1] + dx * sin + dy * cos];
  const [hx, hy] = hip, left = by(-17 * wide, 4 - shrug), right = by(17 * wide, 4 - shrug), headAt = at(by(0, 4), head, LEN.neck);
  const arms = arm(armsBehind ? "far" : "ink", left, leftArm, "far ") + arm(armsBehind ? "far" : "ink", right, rightArm, "");
  Object.assign(joints, { hip, shoulder: right, "far shoulder": left, head: headAt, neck, back: [(neck[0] + hx) / 2, (neck[1] + hy) / 2] });
  const torso = `<path class="ink round" d="M${P(by(-15 * wide, 4 - shrug))}L${P(by(15 * wide, 4 - shrug))}L${P([hx + 8, hy])}L${P([hx - 8, hy])}Z"/>`;
  let legs = [[-9, leftLeg && { flip: true, ...leftLeg }], [9, rightLeg]].filter(([, o]) => o).map(([dx, o]) => leg("ink halo", [hx + dx, hy], o, dx < 0 ? "far " : "")).join("");
  if (leftLeg?.front === 1 && rightLeg?.front === 1) legs = legs.replace('"/><path class="ink halo" d="', "");
  return `${arms}${torso}<circle class="ink" cx="${n(headAt[0])}" cy="${n(headAt[1])}" r="13.5"/>${legs}`;
}

// ---------- equipment ----------
export const floor = (x1 = 14, x2 = 226) => `<path class="line" d="M${x1} ${FLOOR + 1.5}H${x2}"/>`;
export const wall = (x, y = 24) => `<path class="wall" d="M${x + 4} ${y}V${FLOOR}"/>`;
export const box = (x1, x2, top, bottom = FLOOR) => `<rect class="gear" x="${x1}" y="${top}" width="${x2 - x1}" height="${bottom - top}" rx="5"/>`;
export const bench = (x1, x2, top) =>
  `<path class="leg" d="M${x1 + 12} ${top + 8}V${FLOOR - 1}M${x2 - 12} ${top + 8}V${FLOOR - 1}"/><rect class="gear" x="${x1}" y="${top}" width="${x2 - x1}" height="12" rx="5"/>`;
export const dumbbell = ([x, y], cls = "load") =>
  `<g class="${cls}" transform="translate(${n(x)} ${n(y)})"><rect x="-13" y="-2.5" width="26" height="5"/><rect x="-20" y="-9" width="9" height="18" rx="2.5"/><rect x="11" y="-9" width="9" height="18" rx="2.5"/></g>`;
/**
 * Squat stand from the side: on the left and on the right of the lifter an upright with a cup on top, and from it a safety arm
 * back past the lifter, with a lip at its end and a post below. arm / top: height of the arms and of the cups.
 * Draw behind before the figure, front (the near arm) after it, the plate last.
 */
export function rack({ arm = 114, top = 54 } = {}) {
  const armLine = `M52 ${arm - 8}V${arm}H188`, stand = (foot) => `<path class="leg" d="M74 ${arm}V${foot}M188 160L206 ${foot}"/><path class="wall" d="M188 ${top}V${foot}"/><path class="leg" d="M180 ${top - 8}L182 ${top}H194L196 ${top - 18}"/>`;
  return {
    behind: `<g class="beyond" transform="translate(16 -11)">${stand(210)}<path class="safety" d="${armLine}"/></g>${stand(203)}<path class="wall" d="M46 203H210"/>`,
    front: `<path class="safety cased" d="${armLine}"/><path class="safety" d="${armLine}"/>`,
  };
}
const SIDES = [52, 188]; // where the stand is, seen along the body
/** The stand from the lifter's front: the arms point away, so the uprights hide them. Draw after the barbell. */
export const rackFront = SIDES.map((x) => `<path class="leg" d="M${x - 8} 48V54H${x + 8}V48"/><path class="wall" d="M${x} 54V203"/><path class="wall" d="M${x - 5} 203H${x + 5}"/>`).join("");
/** The stand from behind the lifter: the arms come towards the viewer, seen a little from above. arms: draw before the barbell. */
export const rackBack = {
  stands: SIDES.map((x) => `<path class="leg" d="M${x - 8} 48V54H${x + 8}V48"/><path class="wall" d="M${x} 54V200"/>`).join(""),
  arms: SIDES.map((x) => `<path class="leg" d="M${x} 130V203M${x - 8} 203H${x + 8}"/><path class="top" d="M${x - 4} 103H${x + 4}L${x + 9} 118H${x - 9}Z"/><rect class="arms" x="${x - 10}" y="114" width="20" height="15" rx="3"/>`).join(""),
};
/** Grip of the kettlebell at the given point; angle = direction in which the ball hangs. */
export const kettlebell = ([x, y], angle = -90) =>
  `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(-angle - 90)})"><path class="handle" d="M-8 12L-7 3Q-6 0 -3 0H3Q6 0 7 3L8 12"/><circle class="load" cx="0" cy="20" r="13"/></g>`;
/** Resistance band through the given points. */
export const band = (...points) => { const d = `M${points.map(P).join("L")}`; return `<path class="handle rubber" d="${d}"/><path class="rubber in" d="${d}"/>`; };
/** Limb of the front view that lies in front of the body: shoulder, elbow, hand. */
export const inFront = (...points) => `<path class="safety cased" style="stroke-width:17;stroke-linejoin:round" d="M${points.map(P).join("L")}"/><path class="spine" style="stroke-width:12;stroke-linejoin:round" d="M${points.map(P).join("L")}"/>`;
/** Weight plate: `disc` of the side view, or drawn after the figure when it hangs from the hands. */
export const plate = ([x, y], r = 26) =>
  `<circle class="plate" cx="${n(x)}" cy="${n(y)}" r="${r - 2.5}"/><circle class="load" cx="${n(x)}" cy="${n(y)}" r="5"/>`;

// ---------- motion ----------
const tip = ([x, y], angle) => { const a = at([x, y], angle + 142, 11), b = at([x, y], angle - 142, 11); return `M${P(a)}L${P([x, y])}L${P(b)}`; };
export function arrow(from, to, both = false) {
  const t = (Math.atan2(from[1] - to[1], to[0] - from[0]) * 180) / Math.PI;
  return `<path class="move" d="M${P(from)}L${P(to)}${tip(to, t)}${both ? tip(from, t + 180) : ""}"/>`;
}
/** Curved arrow through a control point. */
export function swing(from, ctrl, to, { both = false, dashed = false } = {}) {
  const t = (a, b) => (Math.atan2(a[1] - b[1], b[0] - a[0]) * 180) / Math.PI;
  return `<path class="move${dashed ? " dash" : ""}" d="M${P(from)}Q${P(ctrl)} ${P(to)}"/><path class="move" d="${tip(to, t(ctrl, to))}${both ? tip(from, t(ctrl, from)) : ""}"/>`;
}
export const word = ([x, y], s, size = 24) => `<text x="${x}" y="${y}" font-size="${size}">${s}</text>`;
export const tick = (d) => `<path class="move thin" d="${d}"/>`;

// ---------- colours ----------
const INK = "#0e0e10", WHITE = "#ffffff", RED = "#c8102e";
/** `share` of colour b in colour a, both "#rrggbb". */
const mix = (a, b, share) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - share) + parseInt(b.slice(i, i + 2), 16) * share).toString(16).padStart(2, "0")).join("");
/** Colours of a figure in `ink` with equipment in `load` on a plain ground. */
const palette = (ground, ink = INK, load = WHITE) => ({ ground, ink, load, far: mix(ground, ink, 0.42), line: mix(ground, ink, 0.7), gear: mix(ground, ink, 0.14), steel: mix(ground, ink, 0.55) });
/** Every unit has its colour; silver is for what belongs to none. The app paints its fields with the same ones. */
export const FIELDS = { A: "#4bb1f5", B: "#5fc873", C: "#ffc21a", C_home: "#c9ced6", D: "#c9ced6", none: "#c9ced6" };
export const onField = (unit) => palette(FIELDS[unit] ?? FIELDS.none);
export const PAPER = palette("#ffffff"), NIGHT = palette("#0e0e10", "#f4f4f6", "#0e0e10");

/** The variables are for what scenes.js strokes itself. */
const figure = ({ ground, ink, load, far, line, gear, steel }) => `svg{--f-ground:${ground};--f-ink:${ink};--f-far:${far}}.ink,.round,.spine{fill:${ink}}.halo{stroke:${ground};stroke-width:5;paint-order:stroke}.round{stroke:${ink};stroke-width:16;stroke-linejoin:round}`
  + `.spine{fill:none;stroke:${ink};stroke-width:21;stroke-linecap:round}.far{fill:${far}}.line,.wall,.leg{fill:none;stroke:${line};stroke-width:3;stroke-linecap:round}.wall{stroke-width:8}.safety{fill:none;stroke:${steel};stroke-width:7;stroke-linecap:round}.leg{stroke-width:5}.cased{stroke:${ground};stroke-width:12}.beyond{opacity:.6}.arms{fill:${steel}}.top{fill:${line}}`
  + `.gear{fill:${gear};stroke:${line};stroke-width:3}.load{fill:${load};stroke:${ink};stroke-width:4;stroke-linejoin:round}.handle{fill:none;stroke:${ink};stroke-width:5}.rubber{stroke-width:8;stroke-linejoin:round}.in{fill:none;stroke:${load};stroke-width:3.5}.plate{fill:${load};stroke:${ink};stroke-width:5}`
  + `.move{fill:none;stroke:${ink};stroke-width:5;stroke-linecap:round;stroke-linejoin:round}.dash{stroke-dasharray:1 10}.thin{stroke-width:4}text{fill:${ink};font-family:"Schibsted Grotesk",system-ui,sans-serif;font-weight:700;text-anchor:middle}`
  + `.inset{fill:${WHITE};stroke:${INK};stroke-width:2}text.scale{fill:${INK}}.span{fill:none;stroke:${INK};stroke-width:2.5;stroke-linecap:round}.guide{fill:none;stroke:${INK};stroke-width:2;stroke-dasharray:4 4}.print{fill:${INK}}`;
/** Technique points are white with a dark edge, mistakes red with a white one: both show on the body and on every field. */
export const figureStyle = (colours) => `${figure(colours)}.cue{fill:none;stroke-linecap:round;stroke-linejoin:round}.good{stroke:${WHITE}}.good .under{stroke:${INK}}.bad{stroke:${RED}}.bad .under{stroke:${WHITE}}`;
const FOCUS_STYLE = `.move,text{display:none}.mark{fill:none;stroke:${WHITE};stroke-width:4.5;stroke-linecap:round;stroke-linejoin:round}.lead{stroke-width:3}.edge{stroke:${INK};stroke-width:8.5}.lead.edge{stroke-width:7}.plumb{stroke-width:4;stroke-linecap:butt;stroke-dasharray:7 4}.badge{fill:${INK}}`
  + `text.num{display:inline;fill:${WHITE}}text.scale{display:inline}`;

const badge = ([x, y], i) => `<circle class="badge" cx="${n(x)}" cy="${n(y)}" r="13"/><text class="num" x="${n(x)}" y="${n(y + 5.8)}" font-size="16">${i}</text>`;

/** Seen from above: the prints of feet or hands, `width` relative to shoulder width, which is marked above them. */
export function inset({ kind = "feet", width = 1, out = 8, corner = "l" }) {
  const cx = corner === "l" ? 52 : 188, half = 21 * width;
  const print = kind === "feet"
    ? (s) => `<path class="print" transform="translate(${n(cx + s * half)} 63) rotate(${s * out}) scale(${s} 1)" d="M-6 1Q-8 -8 -6 -13Q-4 -18 0 -17Q6 -15 7 -7Q7 -2 5 3Q0 5 -6 1ZM-5 6Q0 9 5 7L5 12Q4 17 0 17T-5 12Z"/>`
    : (s) => `<path class="print" transform="translate(${n(cx + s * half)} 63) scale(${s} 1)" d="M-6 9Q-6 13 0 13T6 9V-7Q6 -10 4 -10T2 -7Q2 -13 0 -13T-2 -7Q-3 -12 -5 -10L-6 -1L-10 -5Q-13 -5 -12 -2Z"/>`;
  return `<g transform="translate(0 ${corner === "br" ? 112 : 0})"><rect class="inset" x="${cx - 44}" y="8" width="88" height="80" rx="10"/><text class="scale" x="${cx}" y="23.5" font-size="9.7">Schulterbreite</text>`
    + `<path class="guide" d="M${cx - 21} 36V84M${cx + 21} 36V84"/><path class="span" d="M${cx - 21} 31H${cx + 21}M${cx - 21} 27V35M${cx + 21} 27V35"/>${print(-1)}${print(1)}</g>`;
}

/** A far limb closer than this to the near one is covered by it. */
export const COVERED = 15;
/** A pose with the joints it was drawn from, for the moving figure. hide: far limbs to leave out, decided for a whole scene, so that none blinks. */
export function posed(name, draw, hide = null) {
  current = name;
  joints = {};
  gaps = {};
  covered = hide;
  let art;
  try { art = draw(); } finally { covered = null; }
  return { art, joints, gaps };
}

/** Circle of a technique point: drawn behind the figure and wide enough to show around it, so it never covers the part it is about. Kept clear of the lower edge. */
export function ringPath([x, y], r = 13) {
  const wide = r + 6, cy = Math.min(y, FLOOR + 7 - wide);
  return `M${P([x - wide, cy])}a${wide} ${wide} 0 1 0 ${2 * wide} 0a${wide} ${wide} 0 1 0 ${-2 * wide} 0`;
}

/** One numbered marker: a ring on a joint, a line through joints, or an inset seen from above. */
function mark(m, i, pt, placed) {
  let svgOut = "", under = "", spot;
  const away = (p, angle, d) => { const q = at(p, angle, d); return [Math.min(225, Math.max(15, q[0])), Math.min(224, Math.max(15, q[1]))]; };
  if (m.inset) {
    svgOut = inset(m.inset);
    spot = [m.inset.corner ? 138 : 102, m.inset.corner === "br" ? 126 : 14]; // on the corner, clear of the label
  } else {
    const pts = (m.line ?? [m.on]).map(pt);
    const anchor = m.line ? (m.on ? pt(m.on) : pts[Math.floor(pts.length / 2)]) : pts[0];
    const r = m.line ? 0 : (m.r ?? 13) + 6;
    spot = away(anchor, m.dir, m.far ?? 40);
    const twice = (d, cls = "") => `<path class="mark edge${cls}" d="${d}"/><path class="mark${cls}" d="${d}"/>`; // with its edge
    if (!m.line) under = twice(ringPath(anchor, m.r));
    svgOut = twice(`M${P(at(anchor, m.dir, r))}L${P(spot)}`, " lead")
      + (m.dashed ? `<path class="mark edge" d="M${pts.map(P).join("L")}"/><path class="mark plumb" d="M${pts.map(P).join("L")}"/>` : m.line ? twice(`M${pts.map(P).join("L")}`) : "");
    if (m.push !== undefined) { // direction in which the marked part should work
      const a = at(anchor, m.push, r + 5), b = at(anchor, m.push, r + 27);
      svgOut += twice(`M${P(a)}L${P(b)}${tip(b, m.push)}`);
    }
  }
  for (const q of placed) if (dist(q, spot) < 27) warnings.push(`${current}: markers ${i} and ${placed.indexOf(q) + 1} overlap`);
  placed.push(spot);
  return [svgOut, badge(spot, i), under];
}

/**
 * scale / dx / dy fit a pose into the picture; scaling keeps the floor line in place. With focus: all technique points at a glance; draw gets true then.
 * Without colours it is a file for an <img> on the page itself, which follows dark mode.
 */
export function svg(name, draw, { focus, colours } = {}) {
  current = name;
  joints = {};
  const { art, scale = 1, dx = 0, dy = 0 } = draw(Boolean(focus));
  const ox = 120 - 120 * scale + dx, oy = FLOOR - FLOOR * scale + dy;
  const g = scale === 1 && !dx && !dy ? art : `<g transform="translate(${n(ox)} ${n(oy)}) scale(${scale})">${art}</g>`;
  let overlay = "", under = "";
  if (focus) {
    const pt = (a) => {
      const p = Array.isArray(a) ? a : joints[a];
      if (!p) throw new Error(`${name}: no joint "${a}" (${Object.keys(joints).join(", ")})`);
      return [p[0] * scale + ox, p[1] * scale + oy];
    };
    const placed = [], parts = focus.map((m, i) => mark(m, i + 1, pt, placed));
    overlay = parts.map((p) => p[0]).join("") + parts.map((p) => p[1]).join("");
    under = parts.map((p) => p[2]).join("");
  }
  const look = colours ? figure(colours) : `${figure(PAPER)}@media(prefers-color-scheme:dark){${figure(NIGHT)}}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><style>${look}${focus ? FOCUS_STYLE : ""}</style>${under}${g}${overlay}</svg>
`;
}
