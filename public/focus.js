// What to watch in each exercise, shown as numbered markers in the technique view.
// on: joint (see `joints` in rig.js) or [x, y] in pose coordinates; line: joints to connect instead of a ring (dashed: plumb line);
// r: radius of the ring, which lies behind the figure: larger where a plate or the trunk would hide it;
// dir: direction of the number seen from there (degrees, 90 = up); far: its distance; push: arrow, where the part should work;
// inset: stance or grip width seen from above, relative to shoulder width.
//
// Points follow a literature check from December 2026. Most are coaching consensus. Backed by studies: knees may pass the
// toes (PMC10143703), pull-up grip width (PMC4916995), long-lever RKC plank (PubMed 25325773), pelvic tilt before the hip
// flexor stretch (PMC11515218), straight vs bent knee for the calf (PMC4118219). Disputed, so worded as a safe default:
// lumbar flexion under load (PMC13120164), breath holding, elbow angle when pressing (PMC11224528).
// The points under "Weitere Übungen" and "Tier-Zirkel" are coaching consensus throughout.
// Compared with the captions of 126 coaching videos in December 2026: added cues and wording from there are coaching opinion, not studies.
const feet = (width, out, what, how, corner) => ({ inset: { kind: "feet", width, out, corner }, say: [what, how] });
const hands = (width, what, how, corner) => ({ inset: { kind: "hands", width, corner }, say: [what, how] });
const ring = (on, dir, what, how, more) => ({ on, dir, say: [what, how], ...more });
const line = (joints, dir, what, how, more) => ({ line: joints, dir, say: [what, how], ...more });
const BACK = ["hip", "neck"];
const BODY = ["neck", "hip", "ankle"];

export default {
  // ---------- Beine & Hüfte ----------
  "goblet-squat": [
    feet(1.1, 20, "Füße etwas über schulterbreit", "Zehen 15–30° nach außen, der ganze Fuß bleibt am Boden.", "r"),
    ring("knee", 0, "Knie in Zehenrichtung", "Sie dürfen vor die Zehen, aber nicht nach innen fallen.", { far: 46 }),
    line(BACK, 160, "Rücken lang, Brust hoch", "Vor jeder Wdh. einatmen, Bauch fest. Kettlebell eng an der Brust, unten nicht rund werden."),
    ring("hip", 200, "Tief nur mit langem Rücken", "Nur so tief, wie die Fersen unten und der Rücken lang bleiben.", { far: 44 }),
  ],
  "lh-kniebeuge": [
    ring([170, 114], 0, "Ablagen richtig einstellen", "Links und rechts je eine, etwa 5 cm unter dem tiefsten Punkt der Stange. Sie fangen die Hantel; Ablegen vorher üben.", { r: 10, far: 48 }),
    ring([184, 50], 180, "Stange auf Brusthöhe einhängen", "Ohne Zehenstand herausheben, Schulterblätter zusammen, dann 2–3 kleine Schritte zurück.", { r: 10, far: 48 }),
    line(BACK, 235, "Bauch fest vor jeder Wdh.", "Tief einatmen und anspannen, nach dem schwersten Teil ausatmen.", { on: "hip", far: 36 }),
    ring("knee", 0, "Knie in Zehenrichtung", "Sie dürfen vor die Zehen, aber nicht nach innen fallen.", { far: 66 }),
    line([[125, 108], [125, 206]], 0, "Hantel über der Fußmitte", "Von der Seite gesehen bleibt die Stange die ganze Zeit senkrecht darüber.", { on: [125, 201], far: 82, dashed: true }),
    feet(1.15, 20, "Füße 1–1,3× schulterbreit", "Zehen 15–30° nach außen, Druck auf dem ganzen Fuß.", "r"),
  ],
  "rdl-kh": [
    ring("hip", 215, "Hüfte nach hinten schieben", "Bis die Beinrückseite deutlich zieht.", { push: 180 }),
    line(BACK, 100, "Rücken lang", "Vor jeder Wdh. einatmen, Bauch fest. Vom Becken bis zum Kopf eine Linie, nicht rund werden."),
    ring("hand", 0, "Hanteln nah an den Beinen", "Sie gleiten vorn an den Oberschenkeln entlang.", { r: 16, far: 58 }),
    ring("knee", 215, "Knie leicht gebeugt", "Der Kniewinkel bleibt fast gleich.", { far: 54 }),
    feet(0.65, 5, "Füße hüftbreit", "Zehen zeigen nach vorn."),
  ],
  "rdl-lh": [
    ring("shoulder", 0, "Aus dem Rack starten", "Stange auf Hüfthöhe abheben, nicht vom Boden.", { far: 54 }),
    ring("hip", 215, "Hüfte nach hinten schieben", "Knie nur leicht gebeugt, Schienbeine senkrecht. Tiefer nur, solange der Rücken lang bleibt.", { push: 180 }),
    line(BACK, 100, "Rücken lang", "Einatmen, Bauch fest, Brust raus, Schultern fest, nicht rund werden."),
    ring("hand", 0, "Stange nah am Körper", "Sie gleitet an Oberschenkeln und Schienbeinen entlang.", { r: 25, far: 58 }),
    feet(0.7, 5, "Füße hüftbreit", "Zehen nach vorn, der Griff knapp außerhalb der Beine."),
  ],
  "lh-kreuzheben": [
    feet(0.7, 8, "Stange über der Fußmitte", "Füße hüftbreit, Stange etwa 3 cm vor dem Schienbein."),
    ring("shoulder", 0, "Spannung vor dem Zug", "Schienbeine an die Stange, Hüfte nicht weiter senken. Achseln fest, die Stange erst straff ziehen.", { far: 58 }),
    line(BACK, 110, "Rücken lang", "Er behält seine Form und gibt unter Last nicht nach."),
    ring("hand", 0, "Stange am Körper", "Sie bleibt den ganzen Weg an den Beinen. Oben gerade stehen, nicht nach hinten lehnen.", { r: 25, far: 56 }),
  ],
  "kb-kreuzheben": [
    feet(1.1, 15, "KB zwischen den Füßen", "Griff auf Höhe der Fußmitte, auch bei jedem Absetzen."),
    line(BACK, 110, "Rücken lang", "Rumpf fest, Hüfte nach hinten, Schienbeine fast senkrecht."),
    ring("foot", 0, "Boden wegdrücken", "Druck über den ganzen Fuß, die Fersen bleiben unten.", { far: 60 }),
    ring("hip", 215, "Oben gerade stehen", "Gesäß fest, nicht nach hinten lehnen."),
  ],
  "einbeiniges-rdl": [
    ring("hip", 215, "Becken bleibt gerade", "Das freie Bein nicht aufdrehen, seine Zehen zeigen zum Boden.", { far: 42 }),
    ring("far knee", 215, "Standknie leicht gebeugt", "Hüfte nach hinten schieben, das Knie nicht nach innen kippen lassen.", { far: 50 }),
    line(["head", "hip", "ankle"], 95, "Eine Linie", "Kopf, Rücken und freies Bein bewegen sich gemeinsam.", { on: "back" }),
    ring("hand", 0, "Hantel nah am Standbein", "In der Hand gegenüber dem Standbein; sie sinkt senkrecht nach unten.", { r: 15, far: 44 }),
  ],
  "einbeiniges-rdl-kg": [
    ring("hip", 215, "Becken bleibt gerade", "Das freie Bein nicht aufdrehen, seine Zehen zeigen zum Boden.", { far: 42 }),
    line(["head", "hip", "ankle"], 95, "Eine Linie", "Kopf, Rücken und das gestreckte freie Bein bewegen sich gemeinsam.", { on: "back" }),
    ring("far foot", 0, "Fester Stand", "Großzeh, Kleinzeh und Ferse bleiben am Boden.", { far: 44 }),
    ring("far knee", 215, "Standknie leicht gebeugt", "Hüfte nach hinten schieben, nicht in die Hocke gehen. Das Knie kippt nicht nach innen.", { far: 50 }),
  ],
  "bulgarian-split-squat": [
    ring("foot", 0, "Vorderen Fuß weit genug vor", "Füße seitlich versetzt, nicht auf einer Linie. Die Ferse bleibt unten, tief steht das Knie über dem Fuß.", { far: 46 }),
    ring("knee", 0, "Vorderes Knie stabil", "Es zeigt über den zweiten Zeh und fällt nicht nach innen."),
    line(BACK, 180, "Leicht nach vorn neigen", "Oberkörper leicht vor, Rücken lang, Bauch fest."),
    ring("far foot", 95, "Hinterer Fuß nur abgelegt", "Der Fußrücken liegt auf der Bank, die Kraft kommt vom vorderen Bein."),
  ],
  "step-up": [
    ring("foot", 0, "Ganzer Fuß auf der Box", "Auch die Ferse steht oben auf. Die Box ist fest und gibt nicht nach."),
    ring("knee", 0, "Knie über dem Fuß", "Es zeigt in Fußrichtung und fällt nicht nach innen.", { far: 46 }),
    ring("far foot", 180, "Unteres Bein hilft nicht", "Nicht abstoßen, 2 s kontrolliert absenken.", { far: 44 }),
    line(BACK, 180, "Oben ganz aufrichten", "Leicht vorlehnen ist in Ordnung, aber keinen Schwung holen. Oben ohne Hohlkreuz stehen."),
  ],
  "hip-thrust": [
    ring("hip", 262, "Bank sichern, Stange polstern", "Bank an die Wand, Kante mittig am Schulterblatt, dickes Polster in die Hüftbeuge.", { far: 46 }),
    ring("ankle", 0, "Schienbein oben senkrecht", "Füße so setzen, dass die Knie oben etwa 90° haben.", { far: 42 }),
    line(["shoulder", "hip", "knee"], 255, "Oben waagerecht", "Schultern, Hüfte, Knie auf einer Linie, kein Hohlkreuz.", { on: "back", far: 44 }),
    ring("head", 100, "Kinn leicht zur Brust", "Der Kopf folgt dem Rumpf, der Blick geht nach vorn."),
    feet(1, 8, "Füße etwa schulterbreit", "Druck über den ganzen Fuß.", "r"),
  ],
  "glute-bridge": [
    feet(0.75, 5, "Füße hüftbreit, nah am Po", "Die Fingerspitzen erreichen gerade die Fersen.", "r"),
    line(["shoulder", "hip", "knee"], 110, "Gesäß hebt, nicht der Rücken", "Erst das Becken leicht kippen, Rücken flach. Oben 2 s fest anspannen, Rippen unten, langsam ablassen."),
    ring("knee", 0, "Knie bleiben parallel", "Sie zeigen nach vorn und fallen nicht zusammen.", { far: 46 }),
  ],
  "einbeinige-glute-bridge": [
    ring("hip", 110, "Becken waagerecht", "Die freie Seite sinkt nicht ab.", { far: 46 }),
    line(["hip", "shoulder"], 130, "Kein Hohlkreuz", "Die Höhe kommt aus dem Gesäß, nicht aus dem Rücken.", { on: "back" }),
    ring("far foot", 0, "Standfuß fest", "Die Fingerspitzen erreichen gerade die Ferse. Druck über den ganzen Fuß, das Knie über dem Fuß.", { far: 46 }),
  ],
  "wadenheben-stehend": [
    ring("ankle", 215, "Ganz tief, ganz hoch", "Ferse unter Stufenhöhe, oben voll auf den Ballen, je 1 s. In 2–3 s ablassen.", { far: 48 }),
    ring("foot", 0, "Druck über den Großzeh", "Nicht nach außen auf den Kleinzeh kippen.", { r: 9, far: 40 }),
    ring("knee", 0, "Knie lang, nicht überstreckt", "Kein Wippen und kein Schwung aus dem Knie."),
    ring("hand", 180, "Sicher stehen", "Stabile Stufe, Hand an der Wand, Hantel auf der Arbeitsseite.", { r: 15 }),
  ],
  "wadenheben-boden": [
    ring("foot", 215, "Hoch auf den Großzeh", "Oben kurz halten, langsam ablassen.", { far: 50 }),
    ring("knee", 0, "Knie lang, nicht überstreckt", "Kein Wippen und kein Schwung aus dem Knie."),
    line(BACK, 180, "Körper aufrecht", "Die Hand an der Wand hält nur die Balance."),
  ],
  "wadenheben-sitzend": [
    ring("foot", 0, "Vorfuß erhöht", "Ballen auf eine Scheibe, damit die Ferse tief sinken kann.", { r: 10, far: 52 }),
    ring("ankle", 180, "Voller Weg", "Ferse tief, ganz hoch, je 1 s halten.", { far: 36 }),
    ring("knee", 12, "Last knapp hinter dem Knie", "Hanteln auf den Oberschenkeln, nie auf der Kniescheibe.", { far: 56 }),
  ],
  "pogo-hops": [
    ring("ankle", 0, "Kurz und federnd", "Flach aus dem Sprunggelenk hüpfen, kurzer Bodenkontakt, auf dem Vorfuß landen.", { far: 46 }),
    ring("foot", 200, "Fersen bleiben knapp oben", "Sie berühren den Boden kaum.", { r: 9, far: 48 }),
    ring("knee", 0, "Knie fast gestreckt", "Nur minimal nachgeben, Knie über den Füßen.", { far: 46 }),
    line(BACK, 180, "Körper lang und fest", "Bauch angespannt, Blick nach vorn."),
  ],
  "box-jump": [
    ring([130, 158], 180, "Heruntersteigen", "Einen Fuß nach dem anderen, nicht springen. Vor jedem Sprung neu aufstellen.", { r: 9, far: 62 }),
    ring([54, 198], 0, "Mit Schwung abspringen", "Hüfte zurück, Arme nach hinten, dann kräftig nach vorn oben. Der Blick bleibt auf der Box.", { r: 11, far: 42 }),
    ring("foot", 0, "Weich und leise landen", "Ganzer Fuß auf der Box, Hüfte und Knie federn ab.", { far: 44 }),
    ring("knee", 0, "Knie über den Füßen", "Beim Landen nicht nach innen fallen lassen.", { far: 36 }),
    ring("hip", 180, "Oben ganz aufrichten", "Erst stabil stehen, dann die Hüfte strecken."),
  ],
  "kb-swing": [
    ring("hip", 180, "Hüfte, nicht Kniebeuge", "Hüfte nach hinten schieben, Knie nur leicht beugen. Runter einatmen, hoch kräftig ausatmen.", { push: 0 }),
    line(BACK, 180, "Rücken lang", "Unten nicht rund. Oben ganz aufrecht, Gesäß fest, nicht zurücklehnen."),
    ring("hand", 90, "KB hoch durch die Beine", "Unterarme an die Innenschenkel, die KB bleibt über Kniehöhe.", { r: 15 }),
    ring("shoulder", 60, "Arme sind nur Seile", "Bis Brusthöhe schwingen, Schultern nicht hochziehen.", { r: 11, far: 48 }),
    feet(1.05, 10, "Füße etwa schulterbreit", "Zehen nach vorn oder leicht nach außen, Fersen bleiben unten.", "br"),
    ring([138, 197], 90, "Sauber absetzen", "Beide Hände bleiben dran, Rücken lang, KB vor dir abstellen. Nicht verdrehen.", { r: 9, far: 40 }),
  ],

  // ---------- Drücken & Ziehen ----------
  "liegestuetz": [
    line(BODY, 100, "Körper ein Brett", "Bauch und Gesäß fest, die Hüfte hängt nicht durch.", { on: "hip" }),
    ring("shoulder", 325, "Brust bis knapp zum Boden", "Langsam ablassen, den Boden nur antippen.", { far: 54 }),
    ring("elbow", 215, "Ellbogen schräg nach hinten", "Etwa 30–60° vom Körper, nicht seitlich abspreizen.", { r: 11, far: 48 }),
    hands(1.2, "Hände unter den Schultern", "Etwas über schulterbreit, Finger zeigen nach vorn."),
  ],
  "liegestuetz-fuesse-erhoeht": [
    line(BODY, 100, "Körper ein Brett", "Bauch und Gesäß fest, die Hüfte hängt nicht durch.", { on: "hip" }),
    ring("elbow", 215, "Ellbogen schräg nach hinten", "Etwa 30–60° vom Körper, nicht seitlich abspreizen.", { r: 11, far: 48 }),
    hands(1.2, "Hände unter den Schultern", "Etwas über schulterbreit, Finger zeigen nach vorn."),
  ],
  "pike-liegestuetz": [
    ring("hip", 90, "Hüfte hoch, umgedrehtes V", "Die Hüfte bleibt über den Schultern."),
    ring("head", 215, "Kopf vor die Hände", "Kopf und Hände bilden unten ein Dreieck.", { r: 16, far: 50 }),
    ring("elbow", 40, "Ellbogen nach hinten", "Oberarme möglichst parallel, nicht seitlich wegklappen.", { r: 10, far: 52 }),
    line(BACK, 30, "Rücken und Nacken lang", "Kopf in Linie mit dem Rücken. Lieber Knie beugen als Hohlkreuz.", { on: "back" }),
    hands(1.1, "Hände schulterbreit", "Die Finger sind gespreizt.", "r"),
    ring("hand", 0, "Oben ganz strecken", "Arme lang, Schultern aktiv Richtung Ohren schieben.", { r: 10, far: 40 }),
  ],
  "bankdruecken": [
    ring("hand", 180, "Sicher rein und raus", "Hanteln auf den Knien mitnehmen, am Ende zur Brust ziehen.", { r: 11 }),
    ring("shoulder", 215, "Schulterblätter nach hinten", "Nach hinten unten ziehen, die Brust bleibt hoch.", { far: 46 }),
    ring("elbow", 0, "Ellbogen ca. 45–70°", "Unten stehen die Ellbogen unter den Händen, nicht bei 90°.", { r: 11, far: 44 }),
    ring("back", 285, "Langsam ablassen", "2–3 s, bis die Brust angenehm dehnt. Unten nicht federn.", { far: 46 }),
    ring("foot", 0, "Füße fest, Po auf der Bank", "Füße flach am Boden, das Gesäß bleibt auf der Bank.", { far: 42 }),
  ],
  "schulterdruecken": [
    ring("back", 180, "Rippen unten, Po fest", "Bauch und Gesäß fest, nicht ins Hohlkreuz ausweichen.", { r: 25, far: 58 }),
    ring("hand", 0, "Unterarme senkrecht", "Ellbogen leicht vor dem Körper, nicht seitlich abspreizen.", { r: 11 }),
    ring("head", 90, "Oben Arm neben dem Ohr", "Ist die Hantel vorbei, den Kopf leicht nach vorn. Dann bis zur Schulter ablassen.", { r: 16, far: 46 }),
    ring("foot", 0, "Füße hüftbreit", "Knie locker, kein Schwung aus den Beinen.", { far: 48 }),
  ],
  "schulterdruecken-kniend": [
    ring("hip", 215, "Arm auf Seite hinteres Knie", "Gesäß dieser Seite fest, der Rumpf bleibt senkrecht.", { far: 50 }),
    line(["hip", "shoulder"], 180, "Rippen unten", "Nicht zur Seite oder nach hinten lehnen."),
    ring("hand", 180, "Oben Arm neben dem Ohr", "Senkrecht hoch, das Handgelenk über dem Ellbogen.", { r: 11 }),
    ring("far knee", 0, "Beide Knie etwa 90°", "Knie hüftbreit auseinander, nicht auf einer Linie."),
  ],
  "kh-rudern": [
    line(BACK, 100, "Rücken waagerecht und lang", "Rumpf ruhig, beim Ziehen nicht aufdrehen.", { on: "hip" }),
    ring("elbow", 90, "Ellbogen zur Hüfte", "Nah am Körper ziehen, oben 1 s halten, unten Arm ganz strecken.", { r: 11 }),
    ring("shoulder", 65, "Schulter weg vom Ohr", "Schulterblatt nach hinten, nicht hochziehen.", { r: 11, far: 52 }),
    ring("far hand", 0, "Stütze stabil", "Hand unter der Schulter, Knie unter der Hüfte.", { r: 11 }),
  ],
  "inverted-row": [
    line(BODY, 120, "Körper ein Brett", "Gesäß und Bauch fest, Hüfte weder durchhängen noch hochschieben.", { on: "hip" }),
    ring("shoulder", 300, "Brust zur Stange", "Schulterblätter zusammen, Ellbogen nach hinten unten, oben kurz halten.", { far: 46 }),
    hands(1.25, "Griff 1–1,5× schulterbreit", "Stange über der Brustmitte. Vorher prüfen, ob sie fest liegt."),
    ring("ankle", 90, "Steiler ist leichter", "Füße näher heran, wenn die Form bricht. Füße gegen Wegrutschen sichern.", { far: 44 }),
  ],
  "klimmzug": [
    ring("shoulder", 330, "Erst Schultern runter", "Schulterblätter nach unten, dann die Arme beugen.", { far: 58 }),
    hands(1.25, "Griff 1–1,5× schulterbreit", "Nicht extrem breit greifen.", "br"),
    ring("back", 205, "Brust zur Stange", "Bauch fest, Beine ruhig, kein Schwung.", { r: 25, far: 62 }),
    ring("far elbow", 180, "Unten kontrolliert", "Langsam fast strecken, nicht in die Schultern fallen.", { r: 11 }),
  ],
  "klimmzug-negativ": [
    ring([70, 176], 90, "Sicher starten", "Box so hoch, dass du oben ohne Sprung beginnst.", { r: 9, far: 34 }),
    ring("elbow", 0, "4 s gleichmäßig bremsen", "Langsam ablassen, unten nicht durchsacken.", { r: 11, far: 48 }),
    ring("shoulder", 330, "Schultern aktiv", "Oben Schulterblätter zusammen, unten Schultern weg von den Ohren.", { far: 58 }),
    ring("back", 180, "Bauch fest", "Beine ruhig, leicht vor dem Körper.", { r: 25, far: 58 }),
  ],
  "ytw": [
    ring("shoulder", 128, "Y: Arme schräg nach vorn", "Diagonal heben, nicht gerade über den Kopf.", { far: 54 }),
    ring([225, 168], 270, "T und W", "T: Arme gerade zur Seite. W: Ellbogen 90°, Unterarme nach außen drehen, Schulterblätter runter.", { r: 8, far: 38 }),
    ring("hand", 90, "Daumen zeigen nach oben", "Arme leicht nach außen gedreht, langsam heben.", { r: 10 }),
    ring("head", 95, "Stirn knapp über dem Boden", "Nacken lang, Blick nach unten.", { r: 16, far: 50 }),
    line(["hip", "shoulder"], 110, "Klein und langsam", "Schulterblätter zusammenziehen, 1–2 s halten, kein Hohlkreuz.", { on: "hip" }),
  ],

  // ---------- Rumpf ----------
  "dead-bug": [
    line(["hip", "shoulder"], 75, "Unterer Rücken bleibt unten", "Rippen runter, der Rücken drückt leicht in den Boden.", { on: "back", far: 46 }),
    ring("ankle", 90, "Bein langsam strecken", "Nur so tief, wie der Rücken unten bleibt."),
    ring("far hand", 80, "Arm und Gegenbein", "Start: Hüfte und Knie 90°, Arme senkrecht. Diagonal strecken, dabei ausatmen.", { r: 10 }),
  ],
  "dead-bug-kb": [
    ring([67, 110], 90, "Sicher aufnehmen", "KB über die Seite holen und ablegen, nie über dem Gesicht.", { r: 17 }),
    line(["hip", "shoulder"], 75, "Unterer Rücken bleibt unten", "Rippen runter, der Rücken drückt leicht in den Boden.", { on: "back", far: 46 }),
    ring("elbow", 180, "Arme senkrecht", "Die KB steht ruhig über den Schultern.", { r: 11 }),
    ring("ankle", 90, "Bein langsam strecken", "Aus 90° in Hüfte und Knie, nur so tief, wie der Rücken unten bleibt."),
  ],
  "bird-dog": [
    line(BACK, 90, "Rücken ruhig und lang", "Bauch leicht fest, nicht durchhängen."),
    ring("hip", 110, "Becken bleibt gerade", "Beide Hüftknochen zeigen zum Boden.", { far: 46 }),
    ring("far hand", 90, "Lang statt hoch", "Arm und Gegenbein bis auf Rumpfhöhe, 2–3 s halten.", { r: 10 }),
    ring("far knee", 180, "Knie unter der Hüfte", "Die Stützhand steht unter der Schulter.", { r: 11, far: 58 }),
  ],
  "seitstuetz": [
    ring("far elbow", 180, "Ellbogen unter der Schulter", "Den Unterarm fest in den Boden drücken.", { r: 11 }),
    ring("hip", 100, "Hüfte hoch und vorn", "Gesäß fest, nicht absinken, nicht nach hinten kippen.", { far: 44 }),
    line(BODY, 95, "Körper eine Linie", "Kopf, Hüfte und Füße in einer Linie, obere Schulter über der unteren.", { on: "knee" }),
  ],
  "copenhagen": [
    ring("knee", 80, "Erst Knie, dann Fuß", "Mit dem Knie auf der Bank beginnen. Bank an die Wand, Polster darunter."),
    ring("far elbow", 180, "Ellbogen unter der Schulter", "Den Unterarm fest in den Boden drücken.", { r: 11 }),
    line(BODY, 95, "Hüfte hoch, eine Linie", "Hüfte nach vorn, den Körper nicht auf- oder zudrehen.", { on: "hip" }),
    ring("ankle", 90, "Oberes Bein drückt", "Knie oder Fuß fest auf die Bank pressen, das untere Bein schwebt darunter."),
  ],
  "rkc-plank": [
    ring("elbow", 200, "Ellbogen vor die Schultern", "Leicht davor aufsetzen, Ellbogen und Zehen gedanklich zueinander ziehen.", { r: 11, far: 44 }),
    ring("hip", 90, "Becken einrollen, Po fest", "Gesäß und Oberschenkel maximal anspannen, kein Hohlkreuz."),
    line(BODY, 95, "Kurz und hart", "5–10 s volle Spannung, ruhig weiteratmen, kurz lösen, wiederholen.", { on: "knee" }),
  ],
  "stuetz-armheben": [
    feet(1.3, 0, "Füße breiter ist leichter", "Je enger die Füße, desto schwerer."),
    ring("hip", 95, "Hüfte bleibt ruhig", "Nicht drehen oder kippen, Bauch und Gesäß fest."),
    ring("hand", 180, "Hand unter der Schulter", "Den Boden aktiv wegdrücken.", { r: 11 }),
    ring("far hand", 270, "Langsam heben", "Körper bleibt eine Linie, Arm etwa 2 s halten, leise absetzen.", { r: 10, far: 42 }),
  ],
  "hollow-hold": [
    line(["hip", "shoulder"], 85, "Unterer Rücken am Boden", "Hebt er ab, die Beine höher nehmen oder beugen.", { on: "hip", far: 46 }),
    ring("shoulder", 75, "Schultern leicht angehoben", "Kinn etwas zur Brust. Arme nach vorn ist leichter, über Kopf schwerer.", { far: 46 }),
    ring("ankle", 90, "Beine lang und fest", "Füße strecken, Knie zusammen, ruhig weiteratmen."),
  ],
  "ab-rollout": [
    line(BACK, 120, "Nur so weit wie sicher", "Umkehren, bevor der Rücken durchhängt. Eine Wand begrenzt den Weg."),
    ring("hip", 180, "Becken leicht eingerollt", "Gesäß fest, die Hüfte bleibt in der Linie.", { far: 46 }),
    ring("elbow", 20, "Arme lang", "Mit dem Bauch zurückrollen, nicht mit dem Gesäß zuerst.", { r: 11 }),
  ],
  "suitcase-carry": [
    ring("hand", 180, "Sicher aufheben", "Hüfte und Knie beugen, Rücken gerade, nicht seitlich heben.", { r: 11, far: 44 }),
    line(BACK, 180, "Aufrecht bleiben", "Nicht zur Gewichtsseite neigen."),
    ring("shoulder", 0, "Schultern gleich hoch", "Die Schulter mit dem Gewicht nicht hängen lassen.", { far: 46 }),
    ring("foot", 0, "Kurze, ruhige Schritte", "Gleichmäßig gehen, nicht schwanken.", { far: 42 }),
  ],

  // ---------- Aufwärmen & Cool-down ----------
  "rudern": [
    ring("knee", 25, "Erst Beine, dann Zug", "Reihenfolge im Zug: Beine, Körper, Arme.", { far: 50 }),
    ring("hand", 85, "Zurück umgekehrt", "Hände über die Knie, erst dann die Knie beugen.", { r: 11 }),
    line(BACK, 180, "Rücken lang", "Nur leicht zurücklehnen, Bauch fest."),
  ],
  "knie-zur-wand": [
    ring("foot", 180, "Ferse bleibt am Boden", "Hebt sie ab, näher an die Wand.", { far: 46 }),
    ring("knee", 25, "Knie Richtung 2. Zeh", "Gerade zur Wand schieben, nicht nach innen."),
    ring([190, 203], 340, "Abstand steigern", "In 1-cm-Schritten. Normal sind 10–15 cm, erst ab 2 cm mehr zählt es als Fortschritt.", { r: 9, far: 34 }),
  ],
  "hueftwechsel": [
    ring("back", 180, "Oberkörper aufrecht", "Die Hände stützen hinter dem Körper.", { r: 26, far: 62 }),
    ring("knee", 60, "Langsam kippen", "Knie von Seite zu Seite, bis beide etwa 90° gebeugt liegen. Nur schmerzfrei."),
    ring("far foot", 180, "Füße breit", "Breit aufstellen, sie drehen nur mit.", { r: 11, far: 44 }),
  ],
  "worlds-greatest-stretch": [
    ring("foot", 60, "Vorderer Fuß flach", "Die Ferse bleibt unten, das Knie über dem Fuß.", { far: 46 }),
    ring("far knee", 100, "Hinteres Bein lang", "Knie gestreckt, Gesäß angespannt."),
    ring("hand", 180, "Zur Decke aufdrehen", "Mit dem Arm auf der Seite des vorderen Beins, der Blick folgt der Hand.", { r: 11 }),
  ],
  "katze-kuh": [
    ring("back", 90, "Wirbel für Wirbel", "Langsam rund und hohl, mit der Atmung."),
    ring("hand", 0, "Hände unter den Schultern", "Die Arme bleiben gestreckt.", { r: 11 }),
    ring("knee", 180, "Knie unter der Hüfte", "Das Gewicht gleichmäßig verteilen.", { far: 50 }),
    ring("shoulder", 40, "Beim Drehen Becken ruhig", "Eine Hand an den Hinterkopf, Ellbogen zur Decke, Hüfte bleibt stehen.", { far: 46 }),
  ],
  "hueftbeuger-stretch": [
    ring("hip", 200, "Becken aufrichten", "Gesäß auf der Seite des hinteren Beins fest, Becken einrollen, dann leicht nach vorn.", { far: 50 }),
    line(["hip", "shoulder"], 180, "Oberkörper aufrecht", "Nicht ins Hohlkreuz ausweichen."),
    ring("far knee", 215, "Hinteres Knie gepolstert", "Kissen unter das Knie, das vordere steht über dem Fuß.", { r: 11, far: 44 }),
  ],
  "bws-rolle": [
    ring([94, 190], 215, "Rolle unter oberem Rücken", "Nach jedem Durchgang 2–3 cm höher, nicht unter Nacken oder Lendenwirbelsäule.", { r: 17, far: 34 }),
    ring([108, 161], 80, "Am Ende ausatmen", "Kurz bleiben, langsam ausatmen, dann zurück.", { r: 10, far: 50 }),
    ring("head", 100, "Kopf in den Händen", "Der Nacken bleibt entspannt.", { r: 16, far: 62 }),
    ring("hip", 70, "Gesäß bleibt unten", "Die Streckung kommt aus dem oberen Rücken.", { far: 50 }),
  ],
  "wadenstretch": [
    ring("foot", 0, "Ferse am Boden", "Der hintere Fuß zeigt gerade zur Wand.", { far: 44 }),
    ring("knee", 135, "Erst gestreckt, dann gebeugt", "Gestreckt dehnt es die große Wade, gebeugt die tiefe."),
    line(["shoulder", "hip"], 135, "Hüfte nach vorn", "Bis die Wade zieht, nicht schmerzt.", { on: "back" }),
  ],
  "atmung": [
    ring("knee", 60, "Hüfte und Knie 90°", "Füße flach an der Wand, der untere Rücken liegt flach auf.", { far: 36 }),
    ring("shoulder", 95, "Lang ausatmen", "4–5 s durch die Nase ein, 8–10 s aus. Dabei sinken die Rippen.", { far: 46 }),
    ring("hand", 105, "Hand auf dem Bauch", "Erst hebt sich der Bauch, dann werden die Rippen rundum weit.", { r: 11, far: 56 }),
  ],

  // ---------- Weitere Übungen ----------
  "reverse-lunge": [
    ring("far foot", 200, "Weit genug zurück", "Unten steht das vordere Schienbein etwa senkrecht. Hinten auf dem Ballen, das Knie kommt knapp über den Boden.", { far: 30 }),
    ring("knee", 0, "Vorderes Knie stabil", "Es zeigt in Zehenrichtung und fällt nicht nach innen.", { far: 42 }),
    line(BACK, 180, "Leicht nach vorn neigen", "Rücken lang, Bauch fest, die Hanteln hängen ruhig."),
    ring("foot", 0, "Über den vorderen Fuß hoch", "Druck auf dem ganzen Fuß, hinten kaum abstoßen.", { far: 46 }),
  ],
  "seitausfallschritt": [
    ring("foot", 0, "Weit zur Seite treten", "Der ganze Fuß steht flach, die Zehen zeigen nach vorn oder leicht nach außen.", { far: 34 }),
    ring("knee", 0, "Knie in Zehenrichtung", "Das gebeugte Knie fällt nicht nach innen.", { far: 34 }),
    ring("hip", 235, "Hüfte nach hinten setzen", "Rücken lang, Oberkörper leicht nach vorn, wie beim Hinsetzen.", { far: 48, r: 22 }),
    ring("far knee", 120, "Anderes Bein bleibt lang", "Nur so tief, wie es ohne Schmerz in der Leiste geht.", { far: 44 }),
  ],
  "beinbeuger-handtuch": [
    line(["shoulder", "hip", "knee"], 110, "Hüfte oben halten", "Gesäß fest, Schultern, Hüfte und Knie fast auf einer Linie."),
    ring("ankle", 0, "Langsam strecken", "3–4 s, die Fersen gleiten auf einem Handtuch (glatter Boden) oder auf Gleitern (Teppich).", { far: 42 }),
    ring("knee", 60, "Erst nur ablassen", "Am Anfang unten die Hüfte ablegen und die Beine ohne Last zurückholen. Später mit Hüfte oben zurückziehen.", { far: 44 }),
  ],
  "pallof-press": [
    ring([26, 74], 60, "Anker prüfen", "Das Band hängt fest auf Brusthöhe und ist ohne Risse. Näher am Anker ist leichter.", { r: 12, far: 44 }),
    feet(1.2, 8, "Seitlich zum Anker stehen", "Füße gut schulterbreit, Knie weich, Gesäß fest.", "br"),
    ring([136, 74], 60, "Gerade nach vorn drücken", "Von der Brustmitte aus, vorn 2 s halten.", { r: 25, far: 58 }),
    ring("far shoulder", 140, "Nicht zum Band drehen", "Brust und Becken zeigen weiter nach vorn, ruhig weiteratmen.", { r: 12, far: 40 }),
  ],
  "squat-jump-landung": [
    ring("foot", 0, "Leise landen", "Erst der Vorfuß, dann der ganze Fuß, Hüfte und Knie federn ab.", { far: 46 }),
    ring("knee", 20, "Knie in Zehenrichtung", "Beim Landen nicht nach innen fallen lassen.", { far: 50 }),
    ring("hip", 180, "Landung 2 s halten", "Erst ruhig stehen, dann aufrichten und neu ansetzen.", { far: 46 }),
    line(BACK, 150, "Rücken lang", "Oberkörper leicht nach vorn, Bauch fest."),
  ],
  "band-pull-apart": [
    hands(1.1, "Griff etwa schulterbreit", "Breiter greifen ist leichter. Das Band vorher auf Risse prüfen.", "br"),
    ring("hand", 250, "Bis zur Brust ziehen", "Arme fast gestreckt auf Schulterhöhe, hinten 1 s halten.", { r: 11, far: 48 }),
    ring("far shoulder", 125, "Schultern tief", "Schulterblätter zusammen, nicht zu den Ohren ziehen.", { r: 12, far: 44 }),
    ring("back", 200, "Langsam zurück", "2–3 s weit nach vorn greifen, das Band bleibt gespannt. Kein Hohlkreuz.", { r: 25, far: 62 }),
  ],
  "aussenrotation-band": [
    ring([26, 88], 60, "Leichtes Band, fester Anker", "Es hängt auf Ellbogenhöhe. Näher am Anker ist leichter.", { r: 12, far: 40 }),
    ring("elbow", 70, "Ellbogen am Körper", "90° gebeugt, ein gefaltetes Handtuch dazwischen hilft.", { r: 11, far: 54 }),
    ring("hand", 285, "Unterarm nach außen drehen", "30–45° reichen, Handgelenk gerade, langsam in 2–3 s zurück.", { r: 20, far: 48 }),
    ring("hip", 200, "Rumpf bleibt ruhig", "Nicht mitdrehen. Die Schulter bleibt hinten und weg vom Ohr.", { far: 58, r: 22 }),
  ],
  "tibialis-wand": [
    ring("ankle", 215, "Abstand bestimmt die Last", "Die Füße stehen etwa 30–60 cm vor der Wand. Näher heran ist leichter.", { far: 40 }),
    ring("toes", 20, "Zehen zum Schienbein", "Ganz hoch, 1 s halten und langsam ablassen, die Fersen bleiben unten.", { r: 11, far: 42 }),
    ring("knee", 30, "Knie gestreckt", "Po und Rücken bleiben an der Wand."),
  ],
  "hueftabduktion-seitlage": [
    ring("hip", 110, "Becken kippt nicht", "Unteres Bein gebeugt, Hüfte liegt über Hüfte, etwa 30° Beinhöhe reichen.", { far: 52 }),
    line(["hip", "ankle"], 125, "Bein lang, leicht hinten", "Es hebt eine Handbreit hinter dem Körper, nicht davor.", { on: "knee" }),
    ring("ankle", 100, "Zehen nach vorn", "Oder leicht nach unten, die Ferse geht voran.", { far: 42 }),
  ],
  "dead-hang": [
    ring("hand", 0, "Fester Griff", "Etwa schulterbreit, die Daumen um die Stange.", { r: 11 }),
    ring("shoulder", 0, "Schultern leicht aktiv", "Etwas von den Ohren wegziehen, die Arme bleiben lang.", { far: 50 }),
    ring("back", 180, "Ruhig hängen", "Bauch fest, Rippen unten, kein Hohlkreuz. Nicht schwingen, weiteratmen.", { r: 25, far: 60 }),
    ring([152, 183], 20, "Box unter den Füßen", "Hinuntersteigen, nicht springen. Füße darauf nehmen Gewicht ab.", { r: 10, far: 42 }),
  ],
  "farmers-walk": [
    ring("hand", 180, "Sicher aufheben und absetzen", "Hüfte und Knie beugen, Rücken lang.", { r: 11, far: 48 }),
    ring("shoulder", 0, "Schultern tief", "Nicht zu den Ohren ziehen und nicht nach vorn fallen lassen.", { far: 46 }),
    line(BACK, 180, "Groß und aufrecht", "Bauch fest, Blick nach vorn, ruhig atmen.", { on: "back" }),
    ring("foot", 0, "Kurze, ruhige Schritte", "Ferse zuerst, Zehen nach vorn. Der Weg ist frei, die Gewichte schwingen nicht.", { far: 42 }),
  ],
  "adduktoren-rockback": [
    ring("ankle", 0, "Ein Bein zur Seite", "Gestreckt, die Sohle steht flach, das andere Knie bleibt am Boden.", { far: 34 }),
    line(BACK, 80, "Rücken lang", "Er bleibt flach, nur die Hüfte bewegt sich."),
    ring("hip", 120, "Hüfte nach hinten", "Bis es innen am Oberschenkel zieht, kurz halten, zurück.", { push: 180, far: 46 }),
  ],
  "nordic-curl": [
    ring("ankle", 60, "Füße fest verankern", "Gepolstert, der Anker darf nicht nachgeben. Vorher testen, Matte unter die Knie.", { far: 60 }),
    line(["knee", "hip", "neck"], 160, "Knie bis Kopf eine Linie", "Gesäß fest, die Hüfte knickt nicht ein.", { on: "back" }),
    ring("knee", 330, "Langsam bremsen", "3–5 s, die Beinrückseite hält so lange wie möglich.", { far: 48 }),
    ring("hand", 0, "Mit den Händen abfangen", "Unten wie im Liegestütz auffangen und zurückdrücken.", { r: 11, far: 38 }),
  ],
  "turkish-get-up": [
    ring("knee", 20, "Sicher starten", "Auf der Seite mit beiden Händen greifen, auf den Rücken rollen, hochdrücken. Das Knie auf der Kettlebell-Seite ist gebeugt.", { far: 40 }),
    ring("hand", 180, "Arm gestreckt und senkrecht", "Ellbogen durchgestreckt, Handgelenk gerade, der Blick bleibt auf der Kettlebell.", { r: 11 }),
    ring("far hand", 180, "Erst Ellbogen, dann Hand", "Über die freie Seite aufrollen, die Brust hoch.", { r: 11, far: 36 }),
    ring("hip", 235, "Hüfte hoch, Bein durch", "Das gestreckte Bein nach hinten ziehen und das Knie absetzen.", { far: 34 }),
    ring("foot", 0, "Aufstehen und zurück", "Aus dem Halbkniestand hoch, dann dieselben Schritte rückwärts bis zum Boden.", { far: 40 }),
  ],
  "kh-snatch": [
    ring("hand", 0, "Hantel zwischen den Füßen", "Füße hüft- bis schulterbreit, eine Hand am Griff, die Schulter steht über der Hantel.", { r: 15, far: 50 }),
    line(BACK, 110, "Rücken lang", "Bauch fest, Hüfte nach hinten. Schon beim Anheben nicht rund werden."),
    ring("hip", 200, "Kraft aus der Hüfte", "Den Boden wegdrücken und schnell strecken. Erst danach zieht der Ellbogen hoch, die Hantel bleibt nah am Körper.", { push: 90, far: 44 }),
    ring("shoulder", 5, "Oben ruhig fangen", "Arm gestreckt neben dem Ohr, Knie weich, Rippen unten. 1 s halten.", { far: 58 }),
    ring("foot", 215, "In zwei Schritten ablassen", "Erst zur Schulter, dann mit langem Rücken zum Boden. Nicht fallen lassen.", { far: 44 }),
  ],
  "gorilla-row": [
    feet(1.4, 20, "Weiter Stand", "Beide Hanteln stehen zwischen den Füßen, die Zehen zeigen leicht nach außen."),
    line(BACK, 100, "Rücken lang", "Weit vorgebeugt, Knie gebeugt, Bauch fest. Nicht rund werden."),
    ring("elbow", 150, "Ellbogen zur Hüfte", "Nah am Körper ziehen, oben kurz halten.", { r: 11 }),
    ring("shoulder", 20, "Oberkörper bleibt unten", "Kein Schwung, die Brust dreht nicht auf.", { r: 11, far: 60 }),
    ring("far hand", 0, "Seite jedes Mal wechseln", "Die andere Hantel bleibt am Boden. Bei runden Hanteln nicht darauf stützen, sie rollen.", { r: 14, far: 50 }),
  ],
  "arnold-press": [
    ring("hand", 20, "Handflächen zu dir", "Die Hanteln stehen vor den Schultern, die Ellbogen vor dem Körper.", { r: 17, far: 48 }),
    ring("elbow", 330, "Beim Drücken aufdrehen", "Ellbogen nach außen führen. Über dem Kopf zeigen die Handflächen nach vorn.", { r: 11, far: 48 }),
    ring("back", 180, "Rippen unten, Po fest", "Nicht ins Hohlkreuz ausweichen, kein Schwung aus den Beinen.", { r: 25, far: 58 }),
    ring("far hand", 160, "Langsam zurückdrehen", "Auf demselben Weg zurück, 2–3 s, bis die Handflächen wieder zu dir zeigen.", { r: 17, far: 48 }),
  ],
  "holzhacker": [
    ring("hand", 180, "Neben der Hüfte beginnen", "Beide Hände am Griff, Knie leicht gebeugt, Rücken lang.", { r: 17, far: 42 }),
    ring("far foot", 180, "Hüfte und Fuß drehen mit", "Die Ferse auf der Startseite hebt ab und dreht, so bleibt das Knie frei.", { far: 40 }),
    ring("shoulder", 0, "Der Rumpf führt", "Schultern und Hüfte drehen zusammen, die Arme bleiben fast gestreckt.", { far: 50 }),
    ring("back", 335, "Langsam zurück", "Den Schwung oben abfangen, in 2 s zur Hüfte. Erst alle Wdh. einer Seite, dann wechseln.", { r: 22, far: 72 }),
  ],

  // ---------- Tier-Zirkel ----------
  "handgelenk-vorbereitung": [
    ring([157, 202], 0, "Finger weit, Hände flach", "Die Hände stehen unter den Schultern, das Gewicht verteilt sich auf die ganze Hand.", { r: 11, far: 38 }),
    ring("shoulder", 60, "Langsam wippen", "10-mal vor und zurück, 2 s je Richtung, nie in den Schmerz.", { far: 46 }),
    ring("far hand", 270, "Finger drehen", "10-mal mit den Fingern nach hinten, dann 10-mal auf den Fäusten.", { r: 11, far: 22 }),
    ring("hand", 180, "Handballen heben", "5-mal nur die Handballen anheben, die Finger bleiben am Boden.", { r: 11, far: 42 }),
  ],
  "kraehe": [
    ring([148, 202], 215, "Finger weit, Boden greifen", "Hände schulterbreit. Kippst du nach vorn, bremsen die Fingerspitzen.", { r: 11, far: 36 }),
    ring("knee", 90, "Knie hoch an die Oberarme", "So nah an die Achseln wie möglich, die Ellbogen bleiben gebeugt.", { far: 62 }),
    ring("ankle", 180, "Erst ein Fuß, dann beide", "Gewicht langsam nach vorn, bis die Zehen von selbst leicht werden.", { far: 46 }),
    ring("head", 60, "Blick nach vorn", "Etwa 30 cm vor die Fingerspitzen schauen.", { r: 17, far: 48 }),
    ring([205, 200], 20, "Matte als Landeplatz", "Doppelt gefaltet vor den Kopf legen. Raus: Füße absetzen; kippst du, Kinn zur Brust und abrollen.", { r: 11, far: 30 }),
  ],
  "wand-pike-liegestuetz": [
    ring("ankle", 90, "Füße auf Hüfthöhe", "Die Ballen drücken gegen die Wand, barfuß oder mit Schuhen, die nicht rutschen.", { far: 44 }),
    ring("hip", 60, "Hüfte über die Schultern", "Körper wie ein L, Bauch fest, kein Hohlkreuz.", { far: 46 }),
    ring("head", 0, "Kopf vor die Hände", "Kopf und Hände bilden ein Dreieck. Langsam senken, nicht fallen lassen.", { r: 17, far: 48 }),
    ring("elbow", 180, "Ellbogen schräg nach hinten", "Sie klappen nicht zur Seite weg.", { r: 11, far: 48 }),
  ],
  "wandlauf": [
    ring("hand", 0, "Hände nah zur Wand", "Ziel ist eine Handbreit Abstand, die Brust zeigt zur Wand. Bis 45° ist auch gut.", { r: 11, far: 48 }),
    line(BODY, 0, "Körper eine Linie", "Rippen rein, Gesäß fest, den Boden wegdrücken.", { on: "hip", far: 48 }),
    ring("ankle", 0, "Kleine Schritte", "Hände und Füße im Wechsel, 2 m Platz ohne Möbel auf beiden Seiten.", { r: 11, far: 48 }),
    ring("shoulder", 20, "Genauso zurück", "Hände raus, Füße runter, solange noch Kraft da ist. Kippst du, seitlich herausdrehen wie beim Rad; erst weit unten üben.", { r: 12, far: 62 }),
  ],
  "spiderman-liegestuetz": [
    ring("knee", 20, "Knie zum Ellbogen", "Außen am Körper entlang, bei jeder Wiederholung das andere Knie.", { far: 40 }),
    ring("hip", 200, "Hüfte tief und ruhig", "Der Körper bleibt ein Brett und dreht nicht auf.", { r: 20, far: 62 }),
    ring("far elbow", 180, "Ellbogen etwa 45°", "Schräg nach hinten, nicht seitlich abstehend.", { r: 11, far: 44 }),
    ring("shoulder", 40, "Brust knapp über den Boden", "Knie und Brust bewegen sich gleichzeitig, dann zusammen zurück.", { r: 14, far: 58 }),
  ],
  "archer-liegestuetz": [
    ring("far hand", 90, "Hände weit auseinander", "Fast doppelt schulterbreit, Finger leicht nach außen.", { r: 11, far: 40 }),
    ring("shoulder", 50, "Gewicht zu einer Hand", "Die Brust senkt sich neben die Hand auf der Beugeseite.", { r: 15, far: 46 }),
    ring("far elbow", 250, "Anderer Arm fast gestreckt", "Er stützt nur mit. Je weniger er hilft, desto schwerer.", { r: 11, far: 48 }),
    ring("hip", 0, "Körper bleibt ein Brett", "Gesäß und Bauch fest, die Hüfte hängt nicht durch.", { far: 62, r: 20 }),
  ],
  "krabben-reach": [
    ring("foot", 60, "Fersen drücken", "Füße hüftbreit, beide Sohlen bleiben am Boden.", { far: 42 }),
    ring("hip", 75, "Po hoch", "Gesäß fest, bis Knie, Hüfte und Schultern fast auf einer Linie sind.", { far: 50 }),
    ring("far hand", 0, "Stützarm schiebt", "Aktiv in den Boden drücken, nicht in die Schulter sacken.", { r: 11, far: 44 }),
    ring("hand", 60, "Hand über den Kopf", "Weit nach hinten greifen, die Brust geht auf, der Blick folgt der Hand.", { r: 11, far: 46 }),
  ],
  "baerenstand": [
    ring("knee", 0, "Knie knapp über dem Boden", "Etwa 2 cm reichen. Die Knie stehen unter der Hüfte.", { far: 36 }),
    line(BACK, 90, "Rücken flach wie ein Tisch", "Bauch fest, die Hüfte bleibt auf Schulterhöhe."),
    ring("hand", 200, "Hände unter den Schultern", "Den Boden wegdrücken, Finger weit.", { r: 11, dir: 270, far: 22 }),
    ring("far hand", 20, "Abwechselnd anheben", "Eine Hand oder einen Fuß 2 s heben, dann Gegenhand und Gegenfuß. Der Rücken bleibt ruhig.", { r: 11, far: 42 }),
  ],
  "baerengang": [
    ring("hand", 0, "Gegenhand und Gegenfuß", "Sie setzen gleichzeitig auf, zum Beispiel linke Hand und rechter Fuß.", { r: 11, far: 48 }),
    line(BACK, 90, "Rücken flach, Hüfte tief", "Er bleibt so ruhig, dass ein Glas darauf stehen könnte."),
    ring("knee", 20, "Knie tief", "Knapp über dem Boden, ohne ihn zu berühren.", { far: 38 }),
    ring("ankle", 100, "Kleine, leise Schritte", "Langsam ist schwerer. Rückwärts und seitlich genauso.", { r: 11, far: 44 }),
  ],
  "back-widow": [
    ring("elbow", 0, "Ellbogen neben den Rippen", "Etwa 45° vom Körper, die Fäuste zeigen zur Decke. Matte darunter falten.", { r: 11, far: 34 }),
    ring("back", 80, "Brust zur Decke", "Ellbogen in den Boden drücken, Schulterblätter zusammen, oben 2–3 s halten.", { r: 22, far: 62 }),
    ring("hip", 60, "Po bleibt liegen", "Nur der obere Rücken hebt ab, die Beine helfen nicht.", { far: 54, r: 15 }),
    ring("head", 100, "Kinn leicht zur Brust", "Der Nacken bleibt lang und zieht nicht mit.", { r: 17, far: 46 }),
  ],
  "bauchlage-schwimmer": [
    ring("hand", 20, "Weiter, langsamer Bogen", "Von über dem Kopf zur Seite und bis neben die Hüfte, dann zurück.", { r: 11, far: 40 }),
    ring("far hand", 160, "Hände schweben", "Sie berühren den Boden nie. Oben zeigen die Daumen zur Decke.", { r: 11, far: 40 }),
    ring("head", 90, "Stirn auf der Matte", "Der Nacken bleibt lang, der Blick geht zum Boden.", { r: 17, far: 32 }),
    ring("shoulder", 330, "Schultern weg von den Ohren", "Schulterblätter nach unten und zusammen ziehen.", { r: 14, far: 50 }),
  ],
  "boden-leiter": [
    line(["hip", "shoulder"], 85, "Unterer Rücken bleibt rund", "Hebt er ab, die Knie beugen oder die Arme nach vorn nehmen.", { on: "back", far: 46 }),
    ring("ankle", 90, "Als Ganzes schaukeln", "Hollow-Rock: Arme und Beine bleiben fest, nur der runde Rücken rollt."),
    ring("hip", 60, "Dann Hüftheben im Seitstütz", "Auf dem Unterarm die Hüfte senken und heben, gleich oft je Seite.", { far: 50 }),
  ],
};
