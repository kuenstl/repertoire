// The pictograms: one pose per exercise (for some it is in scenes.js). The app draws the large figure from here, in the colour of
// the unit; `npm run icons` writes the small ones of the lists to img/. Technique points are in focus.js.
import { arrow, at, bench, box, dumbbell, floor, front, kettlebell, plate, rack, side, swing, tick, wall, word } from "./rig.js";
import { poses } from "./scenes.js";

const f = floor();
const up = (x, y1 = 130, y2 = 86) => arrow([x, y1], [x, y2]);
const down = (x, y1 = 86, y2 = 130) => arrow([x, y1], [x, y2]);

// Shared poses
const plankAt = (shoulder, slope) => ({ hip: at(shoulder, 180 + slope, 60), torso: slope, ankle: at(shoulder, 180 + slope, 149) });
const lying = { hip: [122, 194], torso: 180 };
const allFours = { hip: [90, 153], torso: 11.5, farLeg: { ankle: [54, 199], bend: "d", foot: 200 } };
const straight = (hand) => ({ hand, bend: "none" });
const hinge = { hip: [90, 120], torso: 18, nearLeg: { ankle: [124, 198] }, farLeg: { ankle: [130, 198] } };
const pulled = { hip: [82, 140], torso: 30, nearLeg: { ankle: [122, 198] }, farLeg: { ankle: [128, 198] } };
const halfKneel = { hip: [106, 153], torso: 90, nearLeg: { ankle: [150, 198], bend: "u" }, farLeg: { ankle: [60, 199], knee: [103, 198], foot: 200 } };
const calf = (dumb) => ({
  scale: 0.86, dx: 6,
  art: f + wall(172, 4) + (dumb ? box(108, 158, 188) : "")
    + side({
      hip: [108, dumb ? 78 : 95], torso: 90,
      farArm: { hand: [168, dumb ? 34 : 50], bend: "d" }, farLeg: { ankle: [70, dumb ? 150 : 166], bend: "r", foot: -50 },
      nearLeg: { ankle: [108, dumb ? 167 : 185], bend: "none", foot: -48 }, nearArm: { hand: [104, dumb ? 81 : 98], bend: dumb ? "none" : "l" },
    }) + (dumb ? dumbbell([104, 84]) : "") + up(204, 180, 128),
});

/** name -> (technique: boolean) => { art, scale, dx, dy } */
export default {
  // ---------- Beine & Hüfte ----------
  "goblet-squat": () => ({ art: f + poses.gobletSide({ d: 1, e: 0 }) + up(196) }),
  "lh-kniebeuge": (technique) => {
    const bar = [125, 102];
    const lifter = side({ hip: [95.5, 161], torso: 53, head: 66, bar, farLeg: { ankle: [124, 198] }, nearLeg: { ankle: [118, 198] }, nearArm: { hand: bar, elbow: at(bar, 225, 31), forearm: true }, disc: plate(bar) });
    if (!technique) return { art: f + lifter + up(196) };
    // The rack appears only here, where a caption explains it: uprights and the two safety arms just under the barbell.
    return { scale: 0.85, dx: -44, art: floor(44, 294) + rack().behind + lifter + rack().front };
  },
  "rdl-kh": () => ({
    art: f + side({ ...hinge, bar: [137, 168], farArm: straight([142, 164]), nearArm: straight([136, 163]) }) + dumbbell([137, 168]) + arrow([66, 118], [28, 118]),
  }),
  "rdl-lh": () => ({
    art: f + side({ ...hinge, bar: [137, 165], nearArm: straight([138, 163]) }) + plate([137, 165]) + arrow([66, 118], [28, 118]),
  }),
  "lh-kreuzheben": () => ({ art: f + side({ ...pulled, bar: [134, 180], nearArm: straight([134, 174]) }) + plate([134, 180]) + up(200) }),
  "kb-kreuzheben": () => ({ art: f + side({ ...pulled, bar: [136, 173], farArm: straight([137, 173]), nearArm: straight([134, 173]), between: kettlebell([136, 173]) }) + up(200) }),
  "einbeiniges-rdl": () => ({
    scale: 0.92, dx: 6,
    art: f + side({ hip: [94, 117], torso: 6, farLeg: { ankle: [118, 198], work: true }, farArm: straight([137, 171]), nearLeg: { ankle: [6, 113], bend: "none", foot: -90 }, nearArm: straight([144, 172]) }) + dumbbell([144, 176]),
  }),
  "einbeiniges-rdl-kg": () => ({
    scale: 0.92, dx: 6,
    art: f + side({ hip: [94, 117], torso: 6, farLeg: { ankle: [118, 198], work: true }, farArm: straight([142, 172]), nearLeg: { ankle: [6, 113], bend: "none", foot: -90 }, nearArm: straight([156, 173]) }) + swing([42, 172], [30, 156], [28, 134]),
  }),
  "bulgarian-split-squat": () => ({
    art: f + poses.splitSquat({ d: 1 }) + down(192),
  }),
  "step-up": () => ({
    scale: 0.94, dx: -4,
    art: f + box(124, 194, 160) + side({ hip: [106, 112], torso: 80, farLeg: { ankle: [88, 197], foot: -18 }, nearLeg: { ankle: [146, 152] }, farArm: { hand: [124, 115] }, nearArm: straight([112, 116]) })
      + dumbbell([112, 120]) + up(212, 116, 66),
  }),
  "hip-thrust": () => ({
    art: wall(2, 90) + f + bench(14, 82, 152) + side({ hip: [128, 142], torso: 178, head: 160, farLeg: { ankle: [176, 198], bend: "u" }, nearLeg: { ankle: [168, 198], bend: "u" }, nearArm: { hand: [126, 119], bend: "d", inside: true }, disc: plate([128, 116], 25) }) + up(204, 132, 88),
  }),
  "glute-bridge": () => ({
    art: f + side({ hip: [116, 166], torso: 208, head: 180, farLeg: { ankle: [168, 198], bend: "u" }, nearLeg: { ankle: [160, 198], bend: "u" }, nearArm: straight([126, 201]) }) + up(112, 138, 92),
  }),
  "einbeinige-glute-bridge": () => ({
    scale: 0.96, dx: -4,
    art: f + side({ hip: [116, 166], torso: 208, head: 180, farLeg: { ankle: [160, 198], bend: "u", work: true }, nearLeg: { ankle: at([116, 166], 30, 89), bend: "none", foot: 90 }, nearArm: straight([126, 201]) }) + up(106, 134, 88),
  }),
  "wadenheben-stehend": () => calf(true),
  "wadenheben-boden": () => calf(false),
  "wadenheben-sitzend": () => ({
    art: f + bench(28, 100, 154) + box(120, 168, 194) + side({ hip: [78, 142], torso: 88, farLeg: { ankle: [128, 173], knee: [128, 134], foot: -45 }, nearLeg: { ankle: [122, 173], knee: [122, 136], foot: -45 }, nearArm: { hand: [116, 118], bend: "d" } })
      + dumbbell([122, 121]) + up(196, 176, 130),
  }),
  "pogo-hops": () => ({
    scale: 0.94,
    art: f + side({ hip: [118, 92], torso: 90, farLeg: { ankle: [122, 180], foot: -55 }, nearLeg: { ankle: [116, 181], foot: -55 }, farArm: { hand: [146, 70], bend: "d" }, nearArm: { hand: [138, 76], bend: "l" } })
      + tick("M88 194H102M142 194H156") + arrow([190, 172], [190, 108], true),
  }),
  "box-jump": () => ({
    scale: 0.96,
    art: f + box(128, 212, 154) + side({ hip: [134, 108], torso: 58, farLeg: { ankle: [172, 146] }, nearLeg: { ankle: [164, 146] }, farArm: { hand: [222, 66] }, nearArm: { hand: [216, 72] } })
      + swing([40, 196], [46, 96], [100, 92], { dashed: true }),
  }),
  "kb-swing": (technique) => ({
    scale: 0.95, dx: technique ? -22 : -8,
    art: f + side({ hip: [96, 110], torso: 92, farLeg: { ankle: [106, 198], bend: "none" }, nearLeg: { ankle: [96, 198], bend: "none" }, farArm: straight([157, 60]), nearArm: straight([156, 63]), between: kettlebell([156, 62], -10) })
      + swing([124, 176], [180, 166], [186, 100], { dashed: true }),
  }),

  // ---------- Drücken & Ziehen ----------
  "liegestuetz": () => {
    const b = plankAt([164, 142], 17);
    return { art: f + side({ hip: b.hip, torso: b.torso, nearLeg: { ankle: b.ankle, bend: "none", foot: -72, toes: 1 }, farArm: { hand: [174, 201], bend: "l" }, nearArm: { hand: [168, 201], bend: "l" } }) + arrow([110, 82], [110, 128], true) };
  },
  "liegestuetz-fuesse-erhoeht": () => {
    const b = plankAt([180, 144], 2);
    return { dx: -4, art: f + bench(12, 66, 162) + side({ hip: b.hip, torso: b.torso, head: 6, nearLeg: { ankle: b.ankle, bend: "none", foot: -75, toes: 1 }, farArm: { hand: [192, 201], bend: "l" }, nearArm: { hand: [186, 201], bend: "l" } }) + arrow([122, 78], [122, 124], true) };
  },
  "pike-liegestuetz": () => ({
    art: f + side({ hip: [96, 104], torso: -46, head: -58, farLeg: { ankle: [70, 188], bend: "none", foot: -60, toes: 1 }, nearLeg: { ankle: [62, 188], bend: "none", foot: -60, toes: 1 }, headOverArm: true, farArm: straight([180, 194]), nearArm: straight([173, 201]) }) + down(182, 84, 130),
  }),
  "bankdruecken": () => ({
    art: f + bench(22, 144, 156) + side({ hip: [122, 144], torso: 180, farLeg: { ankle: [168, 198], bend: "u" }, nearLeg: { ankle: [160, 198], bend: "u" }, farArm: { hand: [72, 84], bend: "r" }, nearArm: { hand: [64, 82], bend: "r" } })
      + dumbbell([64, 78]) + up(112, 118, 72),
  }),
  "schulterdruecken": () => ({
    scale: 0.8,
    art: f + front({ neck: [120, 47], hip: [120, 109], leftArm: { hand: [84, 0], bend: "l" }, rightArm: { hand: [156, 0], bend: "r" }, leftLeg: { ankle: [109, 198], bend: "none", front: 1 }, rightLeg: { ankle: [131, 198], bend: "none", front: 1 } })
      + dumbbell([84, -4]) + dumbbell([156, -4]) + up(38, 60, 12) + up(202, 60, 12),
  }),
  "schulterdruecken-kniend": () => ({
    scale: 0.95,
    art: f + side({ ...halfKneel, nearLeg: halfKneel.farLeg, farLeg: halfKneel.nearLeg, headOverArm: true, farArm: { hand: [142, 146], bend: "d" }, nearArm: { hand: [122, 33], bend: "r" } }) + dumbbell([122, 28]) + up(176, 90, 44),
  }),
  "kh-rudern": () => ({
    art: f + bench(38, 184, 168) + side({ hip: [92, 114], torso: 10, farLeg: { ankle: [56, 161], knee: [99, 160], foot: 200 }, nearLeg: { ankle: [88, 198] }, farArm: straight([156, 163]), nearArm: { hand: [124, 122], elbow: [121, 91] } })
      + dumbbell([124, 126]) + up(206, 122, 78),
  }),
  "inverted-row": () => {
    const b = plankAt([158, 130], 25);
    return { art: f + `<path class="wall" d="M216 60V206"/>` + side({ face: -1, hip: b.hip, torso: b.torso, nearLeg: { ankle: b.ankle, bend: "none", foot: 105 }, nearArm: { hand: [150, 94], elbow: [131, 121] } })
      + `<path class="wall" d="M150 90H216"/><circle class="load" cx="150" cy="90" r="7"/>` + up(100, 114, 68) };
  },
  "klimmzug": () => ({
    scale: 0.95, dy: -2,
    art: `<path class="wall" d="M44 38H196"/>` + front({ neck: [120, 52], hip: [120, 112], leftArm: { hand: [78, 40], bend: "d" }, rightArm: { hand: [162, 40], bend: "d" }, leftLeg: { ankle: [111, 201.5], bend: "none", foot: -60 }, rightLeg: { ankle: [129, 201.5], bend: "none", foot: -60 } }) + up(196, 150, 86),
  }),
  "klimmzug-negativ": () => ({
    scale: 0.92, dy: 4,
    art: box(44, 96, 176, 214) + `<path class="wall" d="M44 12H196"/>` + front({ neck: [120, 62], hip: [120, 122], leftArm: { hand: [82, 14], bend: "l" }, rightArm: { hand: [158, 14], bend: "r" }, leftLeg: { ankle: [111, 211.5], bend: "none", foot: -60 }, rightLeg: { ankle: [129, 211.5], bend: "none", foot: -60 } }) + down(196, 84, 156) + word([198, 188], "4 s"),
  }),
  "ytw": () => ({
    scale: 0.92, dx: 2,
    art: floor(-6) + side({ hip: [102, 195], torso: 12, head: 8, farLeg: { ankle: [16, 199], bend: "none", foot: 200 }, nearLeg: { ankle: [14, 199], bend: "none", foot: 200 }, headOverArm: true, farArm: straight([222, 166]), nearArm: straight([214, 148]) })
      + up(198, 128, 88) + word([92, 116], "Y · T · W", 36),
  }),

  // ---------- Rumpf ----------
  "dead-bug": () => ({
    scale: 0.92, dx: 4,
    art: f + side({ ...lying, farArm: straight([2, 176]), farLeg: { knee: [128, 149], ankle: [171, 146], foot: 80 }, nearLeg: { ankle: [211, 188], bend: "none", foot: 80 }, nearArm: straight([66, 131]) }),
  }),
  "dead-bug-kb": () => ({
    scale: 0.92, dx: 4,
    art: f + side({ ...lying, farArm: straight([74, 131]), farLeg: { knee: [128, 149], ankle: [171, 146], foot: 80 }, nearLeg: { ankle: [211, 188], bend: "none", foot: 80 }, nearArm: straight([66, 131]) }) + kettlebell([68, 130], 90),
  }),
  "bird-dog": () => ({
    scale: 0.92, dx: 8,
    art: f + side({ ...allFours, farLeg: { ...allFours.farLeg, work: true }, farArm: straight([211, 132]), nearLeg: { ankle: [2, 142], bend: "none", foot: -90 }, nearArm: straight([149, 201]), head: 4 }),
  }),
  "seitstuetz": () => {
    const b = plankAt([164, 165], 13);
    return { art: f + side({ hip: b.hip, torso: b.torso, farArm: { elbow: [164, 199], toViewer: true }, nearLeg: { ankle: b.ankle, bend: "none", toViewer: true }, nearArm: straight([166, 101]) }) + up(104, 144, 100) };
  },
  "copenhagen": () => {
    const b = plankAt([180, 165], -7);
    return { dx: -4, art: f + bench(10, 78, 156) + side({ hip: b.hip, torso: b.torso, head: 2, farLeg: { ankle: at(b.hip, 204, 89), bend: "none", toViewer: true }, nearLeg: { ankle: b.ankle, bend: "none", toViewer: true }, farArm: { elbow: [180, 199], toViewer: true }, nearArm: { hand: [134, 150], bend: "u" } }) + up(100, 126, 82) };
  },
  "rkc-plank": () => {
    const b = plankAt([164, 166], 9);
    return { art: f + side({ hip: b.hip, torso: b.torso, nearLeg: { ankle: b.ankle, bend: "none", foot: -75, toes: 1 }, nearArm: { elbow: [175, 198], hand: [206, 201] } }) + arrow([164, 122], [122, 122]) + arrow([44, 122], [86, 122]) };
  },
  "stuetz-armheben": () => {
    const b = plankAt([160, 142], 17);
    return { art: f + side({ hip: b.hip, torso: b.torso, head: 6, nearLeg: { ankle: b.ankle, bend: "none", foot: -72, toes: 1 }, farArm: straight([221, 122]), nearArm: straight([164, 201]) }) + swing([208, 178], [226, 164], [224, 140]) };
  },
  "hollow-hold": () => ({
    scale: 0.9, dx: 6,
    art: f + side({ hip: [116, 195], torso: 161, head: 152, curve: -6, farArm: straight([11, 134]), farLeg: { ankle: [200, 168], bend: "none", foot: 60 }, nearLeg: { ankle: [201, 172], bend: "none", foot: 60 }, nearArm: straight([20, 128]), headOverArm: true }),
  }),
  "ab-rollout": () => ({
    art: floor(6) + `<circle class="plate" cx="189" cy="188" r="17"/><circle class="load" cx="189" cy="188" r="5"/>`
      + side({ hip: [88, 158], torso: 22, head: 10, farLeg: { knee: [80, 199], ankle: [36, 199], foot: 200 }, nearLeg: { knee: [74, 199], ankle: [30, 199], foot: 200 }, farArm: straight([189, 182]), nearArm: straight([187, 183]) }) + arrow([150, 86], [204, 86], true),
  }),
  "suitcase-carry": () => ({
    scale: 0.95, dx: -8,
    art: f + side({ hip: [112, 113], torso: 90, farLeg: { ankle: [88, 194], foot: -25 }, nearLeg: { ankle: [138, 198], foot: 0 }, farArm: { hand: [138, 108], bend: "l" }, nearArm: straight([110, 117]) }) + kettlebell([110, 116]) + arrow([176, 90], [226, 90]),
  }),

  // ---------- Aufwärmen & Cool-down ----------
  "rudern": () => ({
    art: f + `<path class="wall" d="M22 184H214"/><path class="leg" d="M34 188V205M202 188V205"/>` + box(58, 100, 170, 180) + `<circle class="gear" cx="196" cy="152" r="24"/><circle class="line" cx="196" cy="152" r="9"/>`
      + tick("M112 122L190 146").replace("thin", "dash") + side({ hip: [78, 158], torso: 104, farLeg: { ankle: [160, 168], bend: "u", foot: 55 }, nearLeg: { ankle: [154, 170], bend: "u", foot: 55 }, nearArm: { hand: [106, 121], bend: "d" } })
      + `<path class="handle" d="M110 112V130"/>` + arrow([128, 82], [84 + 90, 82], true),
  }),
  "knie-zur-wand": () => ({
    art: f + wall(198) + side({ hip: [142, 160], torso: 84, farLeg: { ankle: [64, 199], knee: [106, 196], foot: 200 }, nearLeg: { ankle: [162, 198], bend: "r" }, farArm: { hand: [193, 78] }, nearArm: { hand: [192, 86], bend: "d" } }) + arrow([82, 128], [122, 128]),
  }),
  "hueftwechsel": () => ({
    art: f + front({ neck: [106, 112], hip: [116, 178], head: 96, armsBehind: true, leftArm: { hand: [58, 200], elbow: [70, 154] }, rightArm: { hand: [150, 200], elbow: [138, 152] }, leftLeg: { knee: [130, 176], ankle: [78, 198], flip: true }, rightLeg: { knee: [170, 186], ankle: [154, 200] } })
      + swing([54, 100], [112, 26], [172, 100], { both: true }),
  }),
  "worlds-greatest-stretch": () => ({
    art: f + side({ hip: [100, 168], torso: 30, head: 38, farArm: straight([156, 200]), farLeg: { ankle: [16, 190], bend: "none", foot: -60, toes: 1 }, nearLeg: { ankle: [146, 198], bend: "u" }, nearArm: straight([154, 76]) })
      + swing([206, 142], [214, 92], [176, 66]),
  }),
  "katze-kuh": () => ({
    dx: 4,
    art: f + side({ hip: [84, 156], torso: 16, head: -38, curve: 44, farLeg: { ankle: [50, 199], knee: [90, 199], foot: 200 }, nearLeg: { ankle: [42, 199], knee: [82, 199], foot: 200 }, farArm: straight([152, 201]), nearArm: straight([144, 201]) })
      + arrow([112, 106], [112, 58], true),
  }),
  "hueftbeuger-stretch": () => ({
    art: f + side({ ...halfKneel, hip: [116, 160], torso: 92, farLeg: { ankle: [48, 199], knee: [91, 198], foot: 200 }, nearLeg: { ankle: [160, 198], bend: "u" }, nearArm: { hand: [118, 146], bend: "l" } }) + arrow([140, 124], [186, 124]),
  }),
  "bws-rolle": () => ({
    art: f + `<circle class="plate" cx="94" cy="190" r="14"/>` + side({ hip: [136, 188], torso: 160, head: 196, curve: 12, farLeg: { ankle: [190, 198], bend: "u" }, nearLeg: { ankle: [182, 198], bend: "u" }, nearArm: { hand: [50, 162], elbow: [58, 137] } }) + swing([88, 116], [48, 98], [22, 136]),
  }),
  "wadenstretch": () => ({
    art: f + wall(198) + side({ hip: [99, 125], torso: 52, farLeg: { ankle: [138, 198] }, nearLeg: { ankle: [46, 198], bend: "none" }, farArm: { hand: [193, 82] }, nearArm: { hand: [192, 94], bend: "d" } }) + down(28, 128, 172),
  }),
  "atmung": () => ({
    art: f + wall(188) + side({ ...lying, farLeg: { knee: [130, 149], ankle: [180, 150], foot: 90 }, nearLeg: { knee: [124, 149], ankle: [174, 152], foot: 90 }, nearArm: { hand: [109, 181], elbow: [89, 199] } }) + tick("M58 116Q70 104 82 116T106 116") + tick("M58 98Q70 86 82 98T106 98"),
  }),

  // ---------- Weitere Übungen: poses shared with the videos ----------
  "reverse-lunge": () => ({ art: f + poses.reverseLunge({ d: 1 }) + arrow([92, 76], [48, 76]) }),
  "seitausfallschritt": () => ({ art: f + poses.sideLunge({ d: 1, e: 0 }) + arrow([72, 84], [116, 84]) }),
  "beinbeuger-handtuch": () => ({ art: f + poses.slidingCurl({ d: 0.5, e: 0 }) + arrow([150, 124], [206, 124], true) }),
  "pallof-press": () => ({ art: f + poses.pallofFront() + word([78, 116], "2 s") }),
  "squat-jump-landung": () => ({ scale: 0.96, dx: -4, art: f + poses.squatJump({ d: 5, e: 0 }) + arrow([204, 84], [204, 146]) + word([204, 74], "2 s") }),
  "band-pull-apart": () => ({ scale: 0.95, art: f + poses.pullApart({ d: 1, e: 0 }) + arrow([72, 96], [36, 96]) + arrow([168, 96], [204, 96]) }),
  "aussenrotation-band": () => ({ scale: 0.95, art: f + poses.rotateOut({ d: 1, e: 0 }) + swing([140, 124], [172, 136], [196, 112]) }),
  "tibialis-wand": () => ({ dx: 16, art: f + poses.toeRaise({ d: 1, e: 0 }) + swing([176, 194], [184, 172], [166, 154]) }),
  "hueftabduktion-seitlage": () => ({ scale: 0.92, dx: 2, art: f + poses.sideLegRaise({ d: 1, e: 0 }) + up(226, 136, 92) }),
  "dead-hang": () => ({ scale: 0.86, dy: 4, art: poses.deadHang({ d: 1, e: 0 }) }),
  "farmers-walk": () => ({ scale: 0.95, dx: -8, art: f + poses.farmerSide({ w: 0 }) + arrow([176, 90], [226, 90]) }),
  "adduktoren-rockback": () => ({ dx: 14, art: f + poses.rockBack({ d: 0.8, e: 0 }) + arrow([88, 108], [40, 108], true) }),
  "nordic-curl": () => ({ art: f + poses.nordic({ d: 0.5, e: 0 }) + swing([112, 62], [168, 58], [204, 100]) }),
  "turkish-get-up": () => ({ scale: 0.95, art: f + poses.getUp({ d: 2 }) + up(180, 130, 82) }),
  "kh-snatch": (technique) => ({ scale: 0.8, art: f + poses.snatch({ d: technique ? 0 : 3, e: 0 }) + swing([150, 190], [192, 90], [160, 0], { dashed: true }) }),
  "gorilla-row": () => ({ art: f + poses.gorillaRow({ d: 1, e: 0 }) + up(206, 150, 106) }),
  "arnold-press": (technique) => ({ scale: 0.8, art: f + poses.arnold({ d: technique ? 0 : 0.7 }) + swing([152, 104], [214, 96], [206, 34]) + swing([88, 104], [26, 96], [34, 34]) }),
  "holzhacker": (technique) => ({ scale: 0.8, art: f + poses.chop({ d: technique ? 0 : 1, e: 0 }) + swing([62, 116], [70, 40], [116, -8], { dashed: true }) }),

  // ---------- Tier-Zirkel: poses shared with the scenes ----------
  "handgelenk-vorbereitung": () => ({ art: f + poses.wristRock({ d: 0.6, e: 0 }) + arrow([96, 100], [150, 100], true) }),
  "kraehe": () => ({ dx: -8, art: f + poses.crow({ d: 2, e: 0 }) }),
  "wand-pike-liegestuetz": () => ({ scale: 0.95, dx: 6, art: f + poses.wallPike({ d: 0, e: 0 }) + down(182, 96, 144) }),
  "wandlauf": () => ({ scale: 0.8, dx: 40, art: f + poses.wallWalk({ d: 1, e: 0 }) + swing([172, 118], [156, 34], [84, -4]) }),
  "spiderman-liegestuetz": () => ({ art: poses.spidermanAbove({ d: 1 }) + swing([152, 190], [196, 170], [188, 116]) }),
  "archer-liegestuetz": () => ({ art: poses.archer({ d: 1, e: 0 }) + arrow([96, 226], [160, 226], true) }),
  "krabben-reach": () => ({ art: f + poses.crabReach({ d: 1, e: 0 }) + swing([118, 92], [84, 62], [40, 84]) }),
  "baerenstand": () => ({ art: f + poses.bearHold({ d: 1, e: 0 }) + word([92, 116], "2 cm") }),
  "baerengang": () => ({ art: f + poses.bearCrawl({ w: 0.8, e: 0 }) + arrow([84, 100], [142, 100]) }),
  "back-widow": () => ({ art: f + poses.backWidow({ d: 1, e: 0 }) + up(100, 156, 112) }),
  "bauchlage-schwimmer": () => ({ scale: 0.94, art: poses.swimmer({ d: 0.35, e: 0 }) + swing([196, 60], [226, 104], [186, 146]) }),
  "boden-leiter": () => ({ scale: 0.9, dx: 6, art: f + poses.hollowRock({ d: 0, e: 0 }) + word([116, 112], "1 · 2 · 3", 36) }),
};
