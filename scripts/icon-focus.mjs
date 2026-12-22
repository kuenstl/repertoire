// What to watch in each exercise, shown as numbered markers in the technique view.
// on: joint (see `joints` in icon-rig.mjs) or [x, y] in pose coordinates; line: joints to connect instead of a ring;
// dir: direction of the number seen from there (degrees, 90 = up); far: its distance; push: arrow, where the part should work;
// inset: stance or grip width seen from above, relative to shoulder width.
const feet = (width, out, what, how, corner) => ({ inset: { kind: "feet", width, out, corner }, say: [what, how] });
const hands = (width, what, how, corner) => ({ inset: { kind: "hands", width, corner }, say: [what, how] });
const ring = (on, dir, what, how, more) => ({ on, dir, say: [what, how], ...more });
const line = (joints, dir, what, how, more) => ({ line: joints, dir, say: [what, how], ...more });
const BACK = ["hip", "neck"];
const BODY = ["neck", "hip", "ankle"];

export default {
  // ---------- Beine & Hüfte ----------
  "goblet-squat": [
    feet(1.1, 15, "Füße schulterbreit", "Zehen leicht nach außen, ganzer Fuß bleibt am Boden.", "r"),
    line(BACK, 180, "Rücken gerade, Brust hoch", "Nicht einrunden, auch ganz unten nicht.", { on: "hip", far: 44 }),
    ring("knee", 0, "Knie nach außen", "In Richtung der Zehen drücken, nicht nach innen fallen lassen.", { far: 46 }),
  ],
  "lh-kniebeuge": [
    feet(1.1, 15, "Füße schulterbreit", "Zehen leicht nach außen, Druck auf dem ganzen Fuß.", "r"),
    line(BACK, 180, "Rücken fest und gerade", "Vor jeder Wiederholung tief einatmen und den Bauch anspannen.", { on: "hip", far: 44 }),
    ring("knee", 0, "Knie über die Zehen", "Knie folgen der Fußrichtung und fallen nicht nach innen.", { far: 46 }),
  ],
  "rdl-kh": [
    feet(0.7, 0, "Füße hüftbreit", "Zehen zeigen nach vorn, Gewicht auf dem ganzen Fuß."),
    line(BACK, 100, "Rücken gerade", "Vom Becken bis zum Kopf eine Linie, Blick schräg nach unten."),
    ring("hip", 215, "Hüfte nach hinten", "Die Bewegung kommt aus der Hüfte, nicht aus dem Rücken.", { push: 180 }),
    ring("knee", 215, "Knie nur leicht gebeugt", "Der Kniewinkel bleibt fast gleich.", { far: 54 }),
  ],
  "rdl-lh": [
    feet(0.7, 0, "Füße hüftbreit", "Zehen zeigen nach vorn, Gewicht auf dem ganzen Fuß."),
    line(BACK, 100, "Rücken gerade", "Vom Becken bis zum Kopf eine Linie."),
    ring("hip", 215, "Hüfte nach hinten", "Tiefer nur, solange der Rücken gerade bleibt.", { push: 180 }),
    ring("hand", 0, "Stange nah am Körper", "Sie gleitet an den Oberschenkeln und Schienbeinen entlang.", { r: 8, far: 58 }),
  ],
  "lh-kreuzheben": [
    feet(0.7, 5, "Füße hüftbreit", "Die Stange liegt über der Fußmitte."),
    line(BACK, 110, "Rücken gerade", "Vor dem Zug Spannung aufbauen, nicht rund ziehen."),
    ring("shoulder", 0, "Arme lang, Schultern fest", "Nicht mit den Armen reißen, sondern den Boden wegdrücken.", { far: 58 }),
    ring("hand", 0, "Stange am Körper", "Sie bleibt den ganzen Weg an den Beinen.", { r: 8, far: 56 }),
  ],
  "kb-kreuzheben": [
    feet(1, 10, "Füße schulterbreit", "Die Kettlebell steht zwischen den Füßen."),
    line(BACK, 110, "Rücken gerade", "Vom Becken bis zum Kopf eine Linie."),
    ring("hip", 215, "Hüfte nach hinten", "Oben Gesäß fest anspannen, nicht ins Hohlkreuz gehen."),
    ring("foot", 0, "Boden wegdrücken", "Druck über den ganzen Fuß, Fersen bleiben unten.", { far: 60 }),
  ],
  "einbeiniges-rdl": [
    line(["head", "hip", "ankle"], 95, "Eine Linie", "Kopf, Rücken und freies Bein bleiben auf einer Linie.", { on: "back" }),
    ring("hip", 215, "Becken gerade", "Beide Hüftknochen zeigen zum Boden, nicht aufdrehen.", { far: 42 }),
    ring("far knee", 215, "Standknie leicht gebeugt", "Stabil über dem Fuß halten, nicht nach innen kippen.", { far: 50 }),
  ],
  "einbeiniges-rdl-kg": [
    line(["head", "hip", "ankle"], 95, "Eine Linie", "Kopf, Rücken und freies Bein bleiben auf einer Linie.", { on: "back" }),
    ring("hip", 230, "Becken gerade", "Beide Hüftknochen zeigen zum Boden, nicht aufdrehen.", { far: 50 }),
    ring("far foot", 0, "Fester Stand", "Großzeh, Kleinzeh und Ferse bleiben am Boden.", { far: 44 }),
  ],
  "bulgarian-split-squat": [
    line(BACK, 180, "Oberkörper aufrecht", "Brust hoch, Bauch fest, nur leicht nach vorn neigen."),
    ring("knee", 0, "Vorderes Knie stabil", "Es zeigt über den zweiten Zeh und fällt nicht nach innen."),
    ring("foot", 0, "Druck auf dem vorderen Fuß", "Das vordere Bein arbeitet, die Ferse bleibt unten.", { far: 46 }),
    ring("far foot", 95, "Hinterer Fuß nur abgelegt", "Er hält die Balance und drückt nicht mit."),
  ],
  "step-up": [
    ring("foot", 0, "Ganzer Fuß auf der Box", "Auch die Ferse steht auf."),
    ring("knee", 0, "Knie über den Zehen", "Es fällt nicht nach innen.", { far: 46 }),
    line(BACK, 180, "Oberkörper aufrecht", "Aufrichten, ohne ins Hohlkreuz zu gehen."),
    ring("far foot", 180, "Nicht abstoßen", "Das untere Bein hilft nicht mit, 2 s kontrolliert absenken.", { far: 44 }),
  ],
  "hip-thrust": [
    ring("head", 110, "Kinn zur Brust", "Der Blick geht nach vorn, nicht zur Decke."),
    line(["shoulder", "hip", "knee"], 265, "Oben waagerecht", "Schultern, Hüfte und Knie auf einer Linie, kein Hohlkreuz.", { on: "back", far: 44 }),
    ring("ankle", 0, "Schienbein senkrecht", "Oben stehen die Knie genau über den Fersen.", { far: 42 }),
    feet(0.8, 5, "Füße hüftbreit", "Druck über die Fersen.", "r"),
  ],
  "glute-bridge": [
    line(["shoulder", "hip", "knee"], 110, "Gerade Linie", "Oben Gesäß 2 s fest anspannen, kein Hohlkreuz."),
    ring("ankle", 0, "Druck über die Fersen", "Die Füße stehen nah am Gesäß.", { far: 46 }),
    feet(0.7, 0, "Füße hüftbreit", "Knie bleiben parallel und fallen nicht auseinander.", "r"),
  ],
  "einbeinige-glute-bridge": [
    ring("hip", 110, "Becken waagerecht", "Die freie Seite sinkt nicht ab.", { far: 46 }),
    line(["shoulder", "hip", "ankle"], 120, "Gerade Linie", "Oberkörper und freies Bein liegen auf einer Linie.", { on: "knee" }),
    ring("far ankle", 0, "Druck über die Ferse", "Nur das Standbein hebt die Hüfte.", { far: 46 }),
  ],
  "wadenheben-stehend": [
    ring("foot", 215, "Hoch auf den Großzeh", "Oben 1 s halten, nicht nach außen kippen.", { far: 50 }),
    ring("knee", 0, "Knie gestreckt", "Das Bein bleibt lang, kein Schwung aus dem Knie."),
    line(BACK, 180, "Körper aufrecht", "Die Hand an der Wand hält nur die Balance."),
  ],
  "wadenheben-boden": [
    ring("foot", 215, "Hoch auf den Großzeh", "Oben kurz halten, langsam ablassen.", { far: 50 }),
    ring("knee", 0, "Knie gestreckt", "Das Bein bleibt lang, kein Schwung aus dem Knie."),
    line(BACK, 180, "Körper aufrecht", "Die Hand an der Wand hält nur die Balance."),
  ],
  "wadenheben-sitzend": [
    ring("ankle", 0, "Voller Weg", "Ferse tief absenken, ganz hoch, je 1 s halten.", { far: 54 }),
    ring("knee", 12, "Gewicht auf den Knien", "Die Hanteln liegen knapp hinter dem Knie, nicht auf der Kniescheibe.", { far: 56 }),
    line(BACK, 180, "Aufrecht sitzen", "Nicht mit dem Oberkörper wippen."),
  ],
  "pogo-hops": [
    ring("ankle", 0, "Aus dem Sprunggelenk", "Kurzer Bodenkontakt, federnd auf dem Vorfuß landen.", { far: 46 }),
    ring("knee", 0, "Knie fast gestreckt", "Nur minimal nachgeben.", { far: 46 }),
    line(BACK, 180, "Körper lang und fest", "Bauch angespannt, Blick nach vorn."),
  ],
  "box-jump": [
    ring("foot", 0, "Weich und leise landen", "Mit dem ganzen Fuß auf der Box, nicht auf der Kante.", { far: 44 }),
    ring("knee", 0, "Knie nach außen", "Beim Landen nicht nach innen fallen lassen.", { far: 36 }),
    line(BACK, 160, "Rücken gerade", "Stabil landen, dann ganz aufrichten."),
    ring([130, 158], 180, "Heruntersteigen", "Nicht von der Box herunterspringen.", { r: 9, far: 62 }),
  ],
  "kb-swing": [
    ring("hip", 180, "Hüfte explosiv strecken", "Der Schwung kommt aus der Hüfte, oben Gesäß fest.", { push: 0 }),
    line(BACK, 180, "Rücken gerade", "Oben aufrecht stehen, nicht nach hinten lehnen."),
    ring("hand", 90, "Arme sind nur Seile", "Bis Brusthöhe schwingen, nicht mit den Schultern heben.", { r: 10 }),
    feet(1.1, 10, "Füße schulterbreit", "Der ganze Fuß bleibt am Boden.", "br"),
  ],

  // ---------- Drücken & Ziehen ----------
  "liegestuetz": [
    line(BODY, 100, "Körper ein Brett", "Hüfte sinkt nicht ab und steht nicht hoch.", { on: "hip" }),
    ring("elbow", 215, "Ellbogen 30–45°", "Nah am Körper führen, nicht seitlich abspreizen.", { r: 11, far: 48 }),
    hands(1.1, "Hände etwas über schulterbreit", "Handgelenke unter den Schultern."),
  ],
  "liegestuetz-fuesse-erhoeht": [
    line(BODY, 100, "Körper ein Brett", "Bauch und Gesäß fest, die Hüfte hängt nicht durch.", { on: "hip" }),
    ring("elbow", 215, "Ellbogen 30–45°", "Nah am Körper führen, nicht seitlich abspreizen.", { r: 11, far: 48 }),
    hands(1.1, "Hände etwas über schulterbreit", "Handgelenke unter den Schultern."),
  ],
  "pike-liegestuetz": [
    ring("hip", 90, "Hüfte bleibt hoch", "Die Form eines umgedrehten V halten."),
    ring("head", 0, "Kopf vor die Hände", "Der Scheitel geht schräg nach vorn Richtung Boden.", { r: 16, far: 46 }),
    line(BACK, 30, "Rücken lang", "Nicht ins Hohlkreuz fallen, lieber die Knie leicht beugen.", { on: "back" }),
    hands(1.1, "Hände schulterbreit", "Finger gespreizt, Ellbogen zeigen schräg nach hinten.", "r"),
  ],
  "bankdruecken": [
    ring("shoulder", 215, "Schulterblätter zusammen", "Nach hinten unten ziehen und dort lassen.", { far: 46 }),
    ring("elbow", 0, "Ellbogen ca. 45°", "Beim Ablassen nicht rechtwinklig abspreizen.", { r: 11, far: 44 }),
    ring("foot", 0, "Füße fest am Boden", "Das Gesäß bleibt auf der Bank.", { far: 42 }),
  ],
  "schulterdruecken": [
    ring("back", 180, "Rippen unten, Bauch fest", "Nicht ins Hohlkreuz ausweichen.", { r: 15, far: 58 }),
    ring("hand", 0, "Senkrecht drücken", "Handgelenke gerade über den Ellbogen.", { r: 11 }),
    ring("hip", 0, "Gesäß anspannen", "Das hält das Becken ruhig.", { far: 58 }),
    ring("foot", 0, "Füße hüftbreit", "Knie locker, kein Schwung aus den Beinen.", { far: 48 }),
  ],
  "schulterdruecken-kniend": [
    line(["hip", "shoulder"], 180, "Oberkörper senkrecht", "Rippen unten, nicht zur Seite oder nach hinten lehnen."),
    ring("hip", 215, "Gesäß fest", "Auf der Seite des hinteren Knies anspannen.", { far: 50 }),
    ring("hand", 180, "Senkrecht hoch", "Oben ist der Arm neben dem Ohr.", { r: 11 }),
    ring("knee", 0, "Vorderes Knie über dem Fuß", "Beide Knie etwa im rechten Winkel."),
  ],
  "kh-rudern": [
    line(BACK, 100, "Rücken waagerecht", "Gerade halten und nicht aufdrehen.", { on: "hip" }),
    ring("elbow", 80, "Ellbogen zur Gesäßtasche", "Nah am Körper ziehen, oben 1 s halten.", { r: 11 }),
    ring("neck", 60, "Nacken lang", "Blick zur Bank, Schulter nicht zum Ohr ziehen.", { r: 11, far: 48 }),
  ],
  "inverted-row": [
    line(BODY, 120, "Körper gestreckt", "Gesäß und Bauch fest, die Hüfte hängt nicht durch.", { on: "hip" }),
    ring("shoulder", 300, "Brust zur Stange", "Schulterblätter zusammenziehen und kurz halten.", { far: 46 }),
    ring("ankle", 90, "Fersen am Boden", "Je flacher der Körper, desto schwerer."),
  ],
  "klimmzug": [
    ring("shoulder", 330, "Schultern tief", "Erst die Schulterblätter nach unten ziehen, dann die Arme beugen.", { far: 58 }),
    ring("back", 180, "Brust zur Stange", "Bauch fest, kein Hohlkreuz.", { r: 15, far: 58 }),
    ring("foot", 0, "Ohne Schwung", "Beine ruhig halten.", { far: 50 }),
  ],
  "klimmzug-negativ": [
    ring("back", 180, "4 s absenken", "Gleichmäßig bremsen, Bauch fest.", { r: 15, far: 58 }),
    ring("shoulder", 330, "Schultern aktiv", "Auch unten nicht in die Schultern fallen lassen.", { far: 58 }),
    ring("elbow", 0, "Bis zum gestreckten Arm", "Dann über die Box wieder nach oben.", { r: 11, far: 48 }),
  ],
  "ytw": [
    ring("head", 95, "Stirn knapp über dem Boden", "Nacken lang, Blick nach unten.", { r: 16, far: 50 }),
    ring("shoulder", 128, "Schulterblätter zusammen", "Nach hinten unten ziehen, nicht zu den Ohren.", { far: 54 }),
    ring("hip", 110, "Hüfte bleibt liegen", "Gesäß leicht anspannen, kein Hohlkreuz."),
  ],

  // ---------- Rumpf ----------
  "dead-bug": [
    line(["hip", "shoulder"], 75, "Unterer Rücken am Boden", "Kein Spalt zwischen Rücken und Boden.", { on: "back", far: 46 }),
    ring("ankle", 90, "Bein langsam strecken", "Nur so tief, wie der Rücken unten bleibt."),
    ring("far hand", 80, "Arm und Gegenbein", "Immer die gegenüberliegende Seite strecken, dabei ausatmen.", { r: 10 }),
  ],
  "dead-bug-kb": [
    line(["hip", "shoulder"], 75, "Unterer Rücken am Boden", "Kein Spalt zwischen Rücken und Boden.", { on: "back", far: 46 }),
    ring("hand", 180, "Arme senkrecht", "Die Kettlebell steht ruhig über den Schultern.", { r: 10 }),
    ring("ankle", 90, "Bein langsam strecken", "Nur so tief, wie der Rücken unten bleibt."),
  ],
  "bird-dog": [
    line(BACK, 90, "Rücken gerade", "Bauch fest, nicht durchhängen."),
    ring("hip", 110, "Becken ruhig", "Beide Hüftknochen zeigen zum Boden.", { far: 46 }),
    ring("far hand", 90, "Lang nach vorn", "Arm und Gegenbein bis auf Rumpfhöhe, 2–3 s halten.", { r: 10 }),
    ring("hand", 0, "Hand unter der Schulter", "Das Knie steht unter der Hüfte.", { r: 11 }),
  ],
  "seitstuetz": [
    ring("far elbow", 180, "Ellbogen unter der Schulter", "Den Unterarm fest in den Boden drücken.", { r: 11 }),
    ring("hip", 100, "Hüfte hoch", "Nicht absinken lassen und nicht nach hinten kippen.", { far: 44 }),
    line(BODY, 95, "Körper eine Linie", "Kopf, Hüfte und Füße in einer Linie.", { on: "knee" }),
  ],
  "copenhagen": [
    ring("far elbow", 180, "Ellbogen unter der Schulter", "Den Unterarm fest in den Boden drücken.", { r: 11 }),
    line(BODY, 110, "Hüfte hoch, eine Linie", "Kopf, Hüfte und oberes Bein auf einer Linie.", { on: "hip" }),
    ring("ankle", 70, "Oberes Bein drückt", "Knie oder Fuß fest auf die Bank pressen."),
  ],
  "rkc-plank": [
    ring("elbow", 200, "Ellbogen zu den Zehen", "Gedanklich zueinander ziehen, ohne dass sich etwas bewegt.", { r: 11, far: 44 }),
    ring("hip", 90, "Gesäß maximal fest", "Becken leicht einrollen, kein Hohlkreuz."),
    line(BODY, 95, "Körper eine Linie", "Alles anspannen und ruhig weiteratmen.", { on: "knee" }),
  ],
  "stuetz-armheben": [
    ring("hip", 95, "Hüfte bleibt ruhig", "Nicht drehen oder zur Seite kippen."),
    line(BODY, 95, "Körper ein Brett", "Bauch und Gesäß fest.", { on: "knee" }),
    ring("hand", 180, "Hand unter der Schulter", "Den Boden aktiv wegdrücken.", { r: 11 }),
    feet(1.3, 0, "Füße breiter als hüftbreit", "Je enger die Füße, desto schwerer."),
  ],
  "hollow-hold": [
    ring("hip", 75, "Unterer Rücken am Boden", "Wenn er abhebt, die Beine höher nehmen oder beugen.", { r: 15, far: 50 }),
    ring("shoulder", 60, "Schultern leicht angehoben", "Das Kinn etwas zur Brust.", { far: 48 }),
    ring("ankle", 90, "Beine lang und fest", "Füße strecken, Knie zusammen."),
  ],
  "ab-rollout": [
    line(BACK, 120, "Kein Hohlkreuz", "Bauch hart, nur so weit rollen, wie der Rücken gerade bleibt."),
    ring("hip", 180, "Hüfte geht mit", "Gesäß fest, die Hüfte schiebt nach vorn.", { far: 46 }),
    ring("elbow", 20, "Arme gestreckt", "Mit dem Bauch zurückziehen, nicht mit den Armen.", { r: 11 }),
  ],
  "suitcase-carry": [
    line(BACK, 180, "Aufrecht bleiben", "Nicht zur Gewichtsseite neigen, der Bauch hält dagegen."),
    ring("shoulder", 0, "Schultern auf gleicher Höhe", "Die Schulter mit dem Gewicht nicht hängen lassen.", { far: 46 }),
    ring("foot", 0, "Kurze, ruhige Schritte", "Gleichmäßig gehen, nicht schwanken.", { far: 42 }),
  ],

  // ---------- Aufwärmen & Cool-down ----------
  "rudern": [
    ring("knee", 25, "Erst Beine, dann Zug", "Zurück umgekehrt: Arme, Oberkörper, Beine.", { far: 50 }),
    line(BACK, 180, "Rücken lang", "Nur leicht nach hinten lehnen, nicht einrunden."),
    ring("hand", 85, "Griff zu den Rippen", "Schultern bleiben tief.", { r: 11 }),
  ],
  "knie-zur-wand": [
    ring("foot", 180, "Ferse bleibt am Boden", "Hebt sie ab, näher an die Wand gehen.", { far: 46 }),
    ring("knee", 25, "Knie über die Zehen", "Gerade zur Wand schieben, nicht nach innen.", { far: 46 }),
    ring("hip", 180, "Becken gerade", "Die Hüfte dreht nicht mit.", { far: 46 }),
  ],
  "hueftwechsel": [
    ring("back", 180, "Oberkörper aufrecht", "Die Hände stützen hinter dem Körper.", { r: 15, far: 62 }),
    ring("knee", 60, "Knie im rechten Winkel", "Langsam von Seite zu Seite kippen."),
    ring("far foot", 180, "Füße bleiben am Boden", "Breit aufstellen, sie drehen nur mit.", { r: 11, far: 44 }),
  ],
  "worlds-greatest-stretch": [
    ring("knee", 100, "Hinteres Bein lang", "Knie gestreckt, Gesäß angespannt."),
    ring("hand", 180, "Zur Decke aufdrehen", "Aus der Brustwirbelsäule drehen, der Blick folgt der Hand.", { r: 11 }),
    ring("far foot", 60, "Vorderer Fuß flach", "Die Ferse bleibt am Boden, das Knie über dem Fuß.", { far: 46 }),
  ],
  "katze-kuh": [
    ring("back", 90, "Wirbel für Wirbel", "Langsam rund und wieder hohl, mit der Atmung."),
    ring("hand", 0, "Hände unter den Schultern", "Die Arme bleiben gestreckt.", { r: 11 }),
    ring("knee", 180, "Knie unter der Hüfte", "Das Gewicht gleichmäßig verteilen.", { far: 50 }),
  ],
  "hueftbeuger-stretch": [
    ring("hip", 200, "Becken aufrichten", "Gesäß fest und erst dann die Hüfte leicht nach vorn schieben.", { far: 50 }),
    line(["hip", "shoulder"], 180, "Oberkörper aufrecht", "Nicht ins Hohlkreuz ausweichen."),
    ring("knee", 60, "Vorderes Knie über dem Fuß", "Das hintere Knie liegt weich auf."),
  ],
  "bws-rolle": [
    ring([94, 190], 215, "Rolle unter dem oberen Rücken", "Nicht unter Nacken oder Lendenwirbelsäule.", { r: 17, far: 34 }),
    ring("head", 100, "Kopf in den Händen", "Der Nacken bleibt entspannt.", { r: 16, far: 62 }),
    ring("hip", 70, "Gesäß bleibt unten", "Die Streckung kommt aus dem oberen Rücken.", { far: 50 }),
  ],
  "wadenstretch": [
    ring("foot", 90, "Ferse am Boden", "Der hintere Fuß zeigt gerade zur Wand.", { far: 44 }),
    line(["shoulder", "hip", "ankle"], 135, "Eine Linie", "Hinteres Bein gestreckt, die Hüfte nach vorn."),
    ring("far knee", 45, "Vorderes Knie beugen", "So weit, bis die hintere Wade zieht."),
  ],
  "atmung": [
    ring("back", 90, "In den Bauch atmen", "Die Hand hebt sich, die Brust bleibt ruhig.", { far: 52 }),
    ring("knee", 60, "Hüfte und Knie 90°", "Die Füße stehen flach an der Wand.", { far: 36 }),
    ring("hip", 0, "Unterer Rücken schwer", "Lang ausatmen, die Rippen sinken.", { far: 38 }),
  ],
};
