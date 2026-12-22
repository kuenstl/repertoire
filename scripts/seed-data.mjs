// Plan data transcribed from the training cards (Trainingskarten A4) and the
// video table of "Krafttrainingsplan Winter – 12 Wochen".
// Edit here, then run `npm run seed` to regenerate migrations/0002_seed.sql.

const FF = "https://www.fitfatherproject.com/";
const FB = "https://fitbod.me/exercises/";
const YT_RDL = "https://www.youtube.com/watch?v=CQp5I9KgdXI";
const PULL = "https://manflowyoga.com/?p=34765";

// id: [name, video, image, step_kg]
export const exercises = {
  "goblet-squat": ["Goblet Squat", FF + "goblet-squat/", "goblet-squat", 4],
  "lh-kniebeuge": ["LH-Kniebeuge", FF + "barbell-back-squat/", "lh-kniebeuge", 2.5],
  "rdl-kh": ["Rumänisches Kreuzheben (KH)", YT_RDL, "rdl-kh", 2],
  "rdl-lh": ["Rumänisches Kreuzheben (LH)", YT_RDL, "rdl-lh", 2.5],
  "einbeiniges-rdl": ["Einbeiniges RDL", "https://www.youtube.com/watch?v=cpANuRYEMyA", "einbeiniges-rdl", 2],
  "bulgarian-split-squat": ["Bulgarian Split Squat", FB + "dumbbell-bulgarian-split-squat", "bulgarian-split-squat", 2],
  "step-up": ["Step-up", FB + "dumbbell-step-up", "step-up", 2],
  "kb-kreuzheben": ["Kettlebell-Kreuzheben", "https://breakingmuscle.com/kettlebell-deadlift/", "kb-kreuzheben", 4],
  "lh-kreuzheben": ["LH-Kreuzheben", "https://startingstrength.com/video/learning-to-deadlift", "lh-kreuzheben", 2.5],
  "hip-thrust": ["Hip Thrust", "https://us.physitrack.com/home-exercise-video/hip-thrust-with-barbell", "hip-thrust", 5],
  "wadenheben-stehend": ["Wadenheben stehend", FB + "standing-dumbbell-calf-raise", "wadenheben-stehend", 2],
  "wadenheben-sitzend": ["Wadenheben sitzend", FB + "seated-dumbbell-calf-raise", "wadenheben-sitzend", 2],
  "liegestuetz": ["Liegestütz", FF + "how-to-do-push-ups/", "liegestuetz", 1],
  "liegestuetz-fuesse-erhoeht": ["Liegestütz, Füße erhöht", FF + "how-to-do-push-ups/", "liegestuetz-fuesse-erhoeht", 1],
  "bankdruecken": ["KH-Bankdrücken", "https://youtube.com/watch?v=WLTU1j7Ur8M", "bankdruecken", 2],
  "kh-rudern": ["Einarmiges KH-Rudern", FF + "one-arm-dumbbell-row/", "kh-rudern", 2],
  "schulterdruecken": ["KH-Schulterdrücken", FB + "standing-dumbbell-shoulder-press", "schulterdruecken", 1],
  "schulterdruecken-kniend": ["Schulterdrücken halb kniend", FB + "standing-dumbbell-shoulder-press", "schulterdruecken-kniend", 1],
  "inverted-row": ["Inverted Row", "https://breakingmuscle.com/inverted-row/", "inverted-row", 1],
  "klimmzug-negativ": ["Klimmzug-Negativ", PULL, "klimmzug-negativ", 1],
  "klimmzug": ["Klimmzug", PULL, "klimmzug", 1],
  "kb-swing": ["Kettlebell-Swing", "https://breakingmuscle.com/?p=163785", "kb-swing", 4],
  "pogo-hops": ["Pogo-Hops", "https://livestrong.com/article/13778678-best-plyometric-exercises-for-runners", "pogo-hops", 1],
  "box-jump": ["Box Jump", "https://www.exercise.com/exercises/box-jump", "box-jump", 1],
  "dead-bug": ["Dead Bug", FB + "dead-bug", "dead-bug", 1],
  "dead-bug-kb": ["Dead Bug mit KB", FB + "dead-bug", "dead-bug-kb", 2],
  "bird-dog": ["Bird Dog", FB + "bird-dog", "bird-dog", 1],
  "seitstuetz": ["Seitstütz", "https://www.mayoclinic.org/connected-care/turn-a-plank-to-challenge-your-core/vid-20307396", "seitstuetz", 1],
  "copenhagen": ["Copenhagen-Seitstütz", "https://www.craftsbury.com/blog/motm-copenhagen-plank-variations-and-progressions", "copenhagen", 1],
  "suitcase-carry": ["Suitcase Carry", "https://d1training.com/blog/2024/july/training-tips-done-right-with-d1-single-arm-suit", "suitcase-carry", 4],
  "ab-rollout": ["Ab-Rollout", FF + "ab-wheel-rollout/", "ab-rollout", 1],
  "rkc-plank": ["RKC-Plank", FF + "rkc-plank", "rkc-plank", 1],
  // Einheit C zuhause
  "ytw": ["Y-T-W in Bauchlage", null, "ytw", 1],
  "pike-liegestuetz": ["Pike-Liegestütz", null, "pike-liegestuetz", 1],
  "einbeiniges-rdl-kg": ["Einbeiniges RDL (Körpergewicht)", "https://www.youtube.com/watch?v=cpANuRYEMyA", "einbeiniges-rdl-kg", 1],
  "einbeinige-glute-bridge": ["Einbeinige Glute Bridge", null, "einbeinige-glute-bridge", 1],
  "wadenheben-boden": ["Wadenheben einbeinig (Boden)", null, "wadenheben-boden", 1],
  "hollow-hold": ["Hollow Hold", null, "hollow-hold", 1],
  "stuetz-armheben": ["Stütz mit Armheben", null, "stuetz-armheben", 1],
  // Aufwärmen & Cool-down
  "rudern": ["Rudern locker", null, "rudern", 1],
  "knie-zur-wand": ["Knie-zur-Wand", null, "knie-zur-wand", 1],
  "hueftwechsel": ["90/90-Hüftwechsel", null, "hueftwechsel", 1],
  "worlds-greatest-stretch": ["World's Greatest Stretch", null, "worlds-greatest-stretch", 1],
  "katze-kuh": ["Katze-Kuh + BWS-Rotation", null, "katze-kuh", 1],
  "glute-bridge": ["Glute Bridge", null, "glute-bridge", 1],
  "hueftbeuger-stretch": ["Hüftbeuger-Stretch", null, "hueftbeuger-stretch", 1],
  "bws-rolle": ["BWS über die Rolle", null, "bws-rolle", 1],
  "wadenstretch": ["Wadenstretch an der Wand", null, "wadenstretch", 1],
  "atmung": ["90/90-Atmung", null, "atmung", 1],
};

const KG = "Körpergewicht";
// item: [label, exercise, displayName|null, cue, sets, reps, rir, rest, target, min, max, perHand, note]
const i = (label, ex, name, cue, sets, reps, rir, rest, target = KG, min = null, max = null, perHand = 0, note = null) =>
  ({ label, ex, name, cue, sets, reps, rir, rest, target, min, max, perHand, note });

export const plan = {
  "1A": [
    i("1", "goblet-squat", null, "KB vor der Brust, zwischen die Beine setzen, Knie in Zehenrichtung, Brust hoch", 3, "8–10", "3–4", "90 s", "12–16 kg", 12, 16, 0, "Kettlebell"),
    i("2", "rdl-kh", "Rumänisches Kreuzheben", "Knie leicht gebeugt, Hüfte nach hinten, Rücken gerade, bis knapp unters Knie", 3, "10", "3–4", "90 s", "2 × 12–16 kg", 12, 16, 1, "Kurzhanteln"),
    i("3a", "bulgarian-split-squat", null, "Hinterer Fuß auf der Bank, senkrecht absenken, vorderes Bein arbeitet", 2, "8 / Seite", "3", "60 s", KG, null, null, 1, "ab W3 2 × 6 kg"),
    i("3b", "kh-rudern", null, "Rücken waagerecht, Ellbogen Richtung Gesäßtasche, oben 1 s halten", 2, "10 / Seite", "3", "60 s", "14–18 kg", 14, 18, 0, "Kurzhantel"),
    i("4a", "wadenheben-stehend", null, "Einbeinig auf Stufe, Ferse tief, ganz hoch auf den Großzeh, je 1 s halten", 3, "12 / Seite", "2–3", "60 s", KG, null, null, 0, "ab 3 × 20: +8 kg"),
    i("4b", "liegestuetz", null, "Körper ein Brett, Ellbogen 30–60° vom Körper, Brust fast zum Boden", 3, "8–12", "3", "60 s", KG, null, null, 0, "ggf. Hände erhöht"),
    i("5", "dead-bug", null, "Unterer Rücken bleibt am Boden, Arm und Gegenbein langsam strecken", 2, "6 / Seite", null, "45 s"),
    i("6", "seitstuetz", null, "Ellbogen unter der Schulter, Hüfte hoch, Körper eine Linie", 2, "20–30 s / Seite", null, "45 s"),
    i("7", "suitcase-carry", null, "Gewicht nur in einer Hand, aufrecht gehen, nicht zur Seite neigen", 2, "20 m / Seite", null, "45 s", "16–20 kg", 16, 20, 0, "KB oder KH"),
  ],
  "1B": [
    i("1", "kb-kreuzheben", null, "KB zwischen den Füßen, Rücken neutral, Boden wegdrücken, oben Gesäß fest", 3, "8", "3–4", "90 s", "16–24 kg", 16, 24, 0, "Kettlebell"),
    i("2", "step-up", null, "Ganzer Fuß auf der Box, nur übers obere Bein hoch, 2 s kontrolliert runter", 3, "8 / Seite", "3", "60–90 s", "0 → 2 × 6–10 kg", 0, 10, 1, "Box 30–40 cm"),
    i("3", "hip-thrust", null, "Schultern an der Bank, Kinn zur Brust, Hüfte hoch bis Oberkörper waagerecht", 3, "10", "3", "60–90 s", "0–40 kg", 0, 40, 0, "Stange gepolstert"),
    i("4a", "wadenheben-sitzend", null, "Gewicht auf den Knien, Fersen tief absenken, ganz hoch, je 1 s halten", 3, "12–15", "2–3", "60 s", "2 × 16–20 kg", 16, 20, 1, "KH auf den Knien"),
    i("4b", "schulterdruecken", null, "Gesäß und Bauch fest, Rippen unten, senkrecht über den Kopf drücken", 3, "8–10", "3", "60 s", "2 × 8–10 kg", 8, 10, 1, "stehend"),
    i("5", "inverted-row", null, "Körper gestreckt unter der Stange, Brust zur Stange ziehen, kurz halten", 3, "8–10", "3", "60 s", KG, null, null, 0, "Stange ca. Hüfthöhe"),
    i("6", "bird-dog", null, "Arm und Gegenbein strecken, 2–3 s halten, Becken bleibt ruhig", 2, "6 / Seite", null, "45 s"),
    i("7", "rkc-plank", null, "Unterarmstütz, alles maximal anspannen, Ellbogen gedanklich zu den Zehen", 3, "15–20 s", null, "45 s"),
  ],
  "1C": [
    i("1", "bankdruecken", null, "Schulterblätter zusammen, KH neben die Brust, Ellbogen ca. 45°", 3, "8–10", "3", "90 s", "2 × 12–14 kg", 12, 14, 1, "Flachbank"),
    i("2", "inverted-row", null, "Stange etwas tiefer als am Donnerstag, Brust zur Stange ziehen", 3, "8–10", "3", "90 s"),
    i("3a", "einbeiniges-rdl", null, "Auf einem Bein, Hüfte nach hinten, freies Bein lang nach hinten, Becken gerade", 3, "8 / Seite", "3–4", "60 s", "8–12 kg", 8, 12, 0, "KH in Gegenhand"),
    i("3b", "schulterdruecken-kniend", null, "Hinteres Knie am Boden, Gesäß fest, einarmig senkrecht hoch", 2, "10 / Seite", "3", "60 s", "10–12 kg", 10, 12, 0, "Kurzhantel"),
    i("4", "ab-rollout", "Ab-Rollout gegen Wand", "Kniend, Bauch hart, nur so weit rollen, wie kein Hohlkreuz entsteht", 3, "6", null, "45 s", KG, null, null, 0, "Wand begrenzt Weg"),
    i("5", "copenhagen", null, "Oberes Knie auf der Bank, Hüfte hoch, Körper eine Linie", 2, "10–15 s / Seite", null, "45 s", KG, null, null, 0, "Knie-Version"),
    i("6", "suitcase-carry", null, "Einseitig tragen, Schultern gleich hoch, ruhige Schritte", 2, "20 m / Seite", null, "45 s", "16–20 kg", 16, 20, 0, "KB oder KH"),
    i("7", "dead-bug", null, "Unterer Rücken am Boden, beim Strecken lang ausatmen", 2, "6 / Seite", null, "45 s"),
  ],
  "2A": [
    i("0", "pogo-hops", "Pogo-Hops (Aufwärmen)", "Kleine, schnelle Sprünge aus den Sprunggelenken, Knie fast gestreckt, leise", 2, "15", null, "60 s"),
    i("1", "lh-kniebeuge", null, "Stange auf oberem Rücken, Hüfte nach hinten-unten, bis parallel, kraftvoll hoch", 4, "5–6", "2–3", "2–3 min", "40–60 kg", 40, 60, 0, "im Rack, Ablagen!"),
    i("2", "rdl-lh", "Rumänisches Kreuzheben", "Stange rasiert die Beine, Hüfte nach hinten, Rücken gerade", 3, "6–8", "2–3", "2 min", "40–60 kg", 40, 60, 0, "Langhantel"),
    i("3a", "bulgarian-split-squat", null, "Mit KH, senkrecht runter, vorderes Knie über den zweiten Zeh", 3, "6–8 / Seite", "2", "90 s", "2 × 6–12 kg", 6, 12, 1, "Kurzhanteln"),
    i("3b", "kh-rudern", null, "Ellbogen zur Gesäßtasche, oben 1 s halten, Oberkörper dreht nicht auf", 3, "8 / Seite", "2", "90 s", "18–24 kg", 18, 24, 0, "Kurzhantel"),
    i("4a", "wadenheben-stehend", null, "Einbeinig mit KH, langsam runter, ganz hoch, oben 1 s halten", 3, "8–10 / Seite", "2", "60–90 s", "8–16 kg", 8, 16, 0, "KH in einer Hand"),
    i("4b", "bankdruecken", null, "Schulterblätter zusammen, Ellbogen ca. 45°, Bank wegdrücken", 3, "6–8", "2", "60–90 s", "2 × 14–20 kg", 14, 20, 1, "Flachbank"),
    i("5", "ab-rollout", "Ab-Rollout kniend", "Bauch hart, Rippen zum Becken, nur so weit, wie kein Hohlkreuz entsteht", 3, "6–8", null, "60 s"),
    i("6", "seitstuetz", null, "Hüfte hoch, Körper eine Linie, ruhig weiteratmen", 2, "30–40 s / Seite", null, "60 s"),
    i("7", "suitcase-carry", "Suitcase Carry schwer", "Einseitig, aufrecht, nicht zur Gewichtsseite neigen", 2, "20–30 m / Seite", null, "60 s", "20–28 kg", 20, 28, 0, "KB oder KH"),
  ],
  "2B": [
    i("0", "kb-swing", null, "Hüftbeuge, Hüfte explosiv strecken, KB bis Brusthöhe, Arme sind nur Seile", 3, "10", "explosiv", "60–90 s", "16 kg", 16, 16, 0, "Kettlebell"),
    i("1", "lh-kreuzheben", null, "Stange über Fußmitte, Rücken neutral, Boden wegdrücken, Stange am Körper", 4, "4–5", "2–3", "2–3 min", "50–80 kg", 50, 80, 0, "Langhantel"),
    i("2", "step-up", null, "Mit KH, nur das obere Bein drückt, zügig hoch, langsam runter", 3, "6–8 / Seite", "2", "90 s", "2 × 8–14 kg", 8, 14, 1, "Kurzhanteln"),
    i("3", "hip-thrust", null, "Langhantel gepolstert, Rippen unten, oben 2 s das Gesäß anspannen", 3, "8", "2", "90 s", "40–70 kg", 40, 70, 0, "Langhantel"),
    i("4a", "wadenheben-sitzend", null, "Schwer, Fersen tief absenken, ganz hoch, je 1 s halten", 3, "10", "2", "60–90 s", "2 × 20–26 kg", 20, 26, 1, "KH auf den Knien"),
    i("4b", "schulterdruecken", null, "Rippen unten, Gesäß fest, kein Hohlkreuz", 3, "6–8", "2", "60–90 s", "2 × 10–14 kg", 10, 14, 1, "stehend"),
    i("5", "klimmzug-negativ", null, "Von der Box nach oben, dann 4 s kontrolliert bis zum gestreckten Arm", 3, "3–5", "2", "90 s", KG, null, null, 0, "oder Inv. Row 3 × 8"),
    i("6", "dead-bug-kb", null, "KB in gestreckten Armen halten, unterer Rücken bleibt am Boden", 2, "6 / Seite", null, "45 s", "8–12 kg", 8, 12, 0, "Kettlebell"),
    i("7", "copenhagen", null, "Knie- oder Fuß-Version auf der Bank, Hüfte hoch, Körper eine Linie", 2, "15–20 s / Seite", null, "45 s"),
  ],
  "2C": [
    i("1", "bankdruecken", null, "Schulterblätter zusammen, Ellbogen ca. 45°, Bank wegdrücken", 3, "6–8", "2", "90 s", "2 × 14–20 kg", 14, 20, 1, "Flachbank"),
    i("2", "klimmzug-negativ", null, "Von der Box nach oben, dann 4 s kontrolliert bis zum gestreckten Arm", 3, "3–5", "2", "90 s"),
    i("3a", "einbeiniges-rdl", null, "Hüfte nach hinten, freies Bein lang nach hinten, beide Hüftknochen zum Boden", 3, "8 / Seite", "3", "60 s", "12–16 kg", 12, 16, 0, "KH in Gegenhand"),
    i("3b", "liegestuetz-fuesse-erhoeht", null, "Füße auf der Bank, Körper ein Brett, Brust fast zum Boden", 2, "8–12", "2–3", "60 s"),
    i("4", "ab-rollout", "Ab-Rollout kniend", "Bauch hart, Rippen zum Becken, kein Hohlkreuz", 3, "8", null, "45 s"),
    i("5", "suitcase-carry", null, "Einseitig tragen, aufrecht, Schultern gleich hoch", 2, "30 m / Seite", null, "45 s", "20–28 kg", 20, 28, 0, "KB oder KH"),
    i("6", "copenhagen", null, "Knie- oder Fuß-Version auf der Bank, Hüfte hoch", 2, "15–20 s / Seite", null, "45 s"),
    i("7", "bird-dog", null, "Arm und Gegenbein strecken, 3 s halten, Becken ruhig", 2, "6 / Seite", null, "45 s"),
  ],
  "3A": [
    i("0", "pogo-hops", "Pogo-Hops (Aufwärmen)", "Erst beidbeinig, dann einbeinig, kurzer leiser Bodenkontakt", 2, "15 + 2 × 10 / Seite", null, "60 s"),
    i("1", "box-jump", null, "Maximal explosiv springen, weich landen, heruntersteigen statt springen", 3, "4", "volle Pause", "90 s", "Box 40–50 cm"),
    i("2", "lh-kniebeuge", null, "Kontrolliert runter, aus der Tiefe so schnell wie möglich hoch", 4, "3–5", "2", "3 min", "60–90 kg", 60, 90, 0, "im Rack, Ablagen!"),
    i("3", "rdl-lh", "Rumänisches Kreuzheben", "Hüfte nach hinten, Rücken gerade, Aufrichten zügig", 3, "5–6", "2", "2 min", "60–90 kg", 60, 90, 0, "Langhantel"),
    i("4a", "bulgarian-split-squat", "Bulgarian Split Squat schwer", "Kontrolliert runter, explosiv hoch, Knie über dem zweiten Zeh", 3, "5–6 / Seite", "2", "90 s", "2 × 12–22 kg", 12, 22, 1, "Kurzhanteln"),
    i("4b", "kh-rudern", "Einarmiges KH-Rudern schwer", "Ellbogen zur Gesäßtasche, kein Schwung aus dem Oberkörper", 3, "6–8 / Seite", "2", "90 s", "22–32 kg", 22, 32, 0, "Kurzhantel"),
    i("5a", "wadenheben-stehend", "Wadenheben stehend schwer", "Langsam runter, unten 1 s, explosiv hoch auf den Großzeh", 4, "6–8 / Seite", "1–2", "90 s", "16–35 kg", 16, 35, 0, "KH oder Weste"),
    i("5b", "bankdruecken", null, "Schulterblätter zusammen, Ellbogen ca. 45°, zügig hochdrücken", 3, "5–6", "2", "90 s", "2 × 18–24 kg", 18, 24, 1, "Flachbank"),
    i("6", "ab-rollout", null, "Weiter ausrollen als in Phase 2, Rücken bleibt rund-neutral", 3, "8–10", null, "60 s"),
    i("7", "suitcase-carry", null, "Schwer, einseitig, aufrecht gehen", 2, "30 m / Seite", null, "60 s", "24–32 kg", 24, 32, 0, "KB oder KH"),
  ],
  "3B": [
    i("0", "kb-swing", null, "Schwerere KB, Hüfte schnappt explosiv, oben aufrecht mit festem Gesäß", 4, "8", "explosiv", "60–90 s", "20–24 kg", 20, 24, 0, "Kettlebell"),
    i("1", "lh-kreuzheben", null, "Spannung aufbauen, dann zügig hochziehen, Stange bleibt am Körper", 3, "3–4", "2", "3 min", "80–110 kg", 80, 110, 0, "Langhantel"),
    i("2", "step-up", "Step-up schwer", "Kniehohe Box, explosiv hoch, 2 s kontrolliert runter", 3, "5 / Seite", "2", "90 s", "2 × 14–22 kg", 14, 22, 1, "Kurzhanteln"),
    i("3", "hip-thrust", null, "Explosiv hoch, oben 2 s halten, Rippen bleiben unten", 3, "6", "2", "90 s", "70–100 kg", 70, 100, 0, "Langhantel"),
    i("4a", "wadenheben-sitzend", "Wadenheben sitzend schwer", "Unten 1 s halten, explosiv hoch, oben 1 s halten", 4, "8", "1–2", "60–90 s", "2 × 24–32 kg", 24, 32, 1, "oder LH 50–70 kg"),
    i("4b", "schulterdruecken", null, "Rippen unten, Gesäß fest, Kopf durchs Fenster der Arme", 3, "5–6", "2", "90 s", "2 × 12–16 kg", 12, 16, 1, "stehend"),
    i("5", "klimmzug", null, "Mit Band oder Maschine assistiert, sonst negativ mit 4 s Absenken", 3, "max. − 2", null, "2 min", KG, null, null, 0, "ggf. mit Band"),
    i("6", "bird-dog", "Bird Dog mit Pause", "Arm und Gegenbein strecken, 3 s halten, Becken ruhig", 2, "6 / Seite", null, "45 s"),
    i("7", "rkc-plank", null, "Unterarmstütz, alles maximal anspannen, Becken nach hinten kippen", 3, "20–30 s", null, "45 s"),
    i("8", "copenhagen", null, "Fuß-Version auf der Bank, Hüfte hoch, Körper eine Linie", 2, "20–30 s / Seite", null, "45 s"),
  ],
  "3C": [
    i("1", "bankdruecken", null, "Kontrolliert runter, zügig hochdrücken, Schulterblätter bleiben zusammen", 3, "5–6", "2", "2 min", "2 × 18–24 kg", 18, 24, 1, "Flachbank"),
    i("2", "klimmzug", null, "Mit Band assistiert oder negativ, Brustbein zur Stange", 3, "max. − 2", null, "2 min", KG, null, null, 0, "ggf. mit Band"),
    i("3a", "einbeiniges-rdl", null, "Hüfte nach hinten, freies Bein lang, Becken bleibt gerade", 3, "6–8 / Seite", "2–3", "60–90 s", "14–20 kg", 14, 20, 0, "KH in Gegenhand"),
    i("3b", "schulterdruecken-kniend", null, "Hinteres Knie am Boden, Gesäß fest, einarmig senkrecht hoch", 3, "6–8 / Seite", "2", "60–90 s", "12–16 kg", 12, 16, 0, "Kurzhantel"),
    i("4", "ab-rollout", null, "Bauch hart, so weit wie sauber möglich, mit dem Bauch zurückziehen", 3, "8–10", null, "45 s"),
    i("5", "suitcase-carry", "Suitcase Carry schwer", "Einseitig, aufrecht, nicht zur Gewichtsseite neigen", 2, "30 m / Seite", null, "45 s", "24–32 kg", 24, 32, 0, "KB oder KH"),
    i("6", "copenhagen", null, "Fuß-Version auf der Bank, Hüfte hoch, Körper eine Linie", 2, "20–30 s / Seite", null, "45 s"),
    i("7", "dead-bug-kb", null, "KB in gestreckten Armen, Rücken am Boden, langsam 5 s strecken", 2, "6 / Seite", null, "45 s", "10–14 kg", 10, 14, 0, "Kettlebell"),
  ],
};

// Einheit C zuhause: one row per exercise, [sets, reps, note] per phase.
const home = [
  ["1a", "liegestuetz", "Körper ein Brett, Ellbogen 30–60° vom Körper, Brust fast zum Boden", "60 s",
    [3, "8–12", "normal"], [3, "8–10", "3 s ab, 1 s Pause unten"], [3, "6–8", "eng, Hände unter der Brust"]],
  ["1b", "ytw", "Stirn knapp über dem Boden, Arme als Y, dann T, dann W anheben, Schulterblätter zusammen", "60 s",
    [2, "6 je Buchstabe", null], [3, "8 je Buchstabe", "je 2 s oben halten"], [3, "10 je Buchstabe", "je 3 s oben halten"]],
  ["2a", "pike-liegestuetz", "Hüfte hoch wie ein umgedrehtes V, Kopf vor die Hände Richtung Boden, hochdrücken", "60 s",
    [3, "5–8", "normal"], [3, "8–10", "normal"], [3, "8", "3 s ab"]],
  ["2b", "einbeiniges-rdl-kg", "Hüfte nach hinten, freies Bein lang nach hinten, Becken bleibt gerade", "60 s",
    [3, "8 / Seite", "ruhig"], [3, "10 / Seite", "3 s ab"], [3, "10 / Seite", "2 s unten halten"]],
  ["3a", "einbeinige-glute-bridge", "Ein Bein gestreckt in der Luft, über die Ferse Hüfte hoch, Becken bleibt waagerecht", "60 s",
    [3, "10 / Seite", "1 s oben"], [3, "12 / Seite", "2 s oben"], [3, "15 / Seite", "3 s oben"]],
  ["3b", "wadenheben-boden", "Am Boden, eine Hand an der Wand, ganz hoch auf den Großzeh, langsam runter", "60 s",
    [2, "15 / Seite", "ruhig"], [3, "15 / Seite", "3 s ab"], [3, "20 / Seite", "3 s ab, 2 s oben"]],
  ["4", "dead-bug", "Unterer Rücken bleibt am Boden, Arm und Gegenbein langsam strecken", "45 s",
    [2, "6 / Seite", "ruhig"], [3, "6 / Seite", "5 s strecken"], [3, "8 / Seite", "5 s strecken"]],
  ["5", "seitstuetz", "Ellbogen unter der Schulter, Hüfte hoch, Körper eine Linie", "45 s",
    [2, "20–30 s / Seite", null], [2, "30–40 s / Seite", null], [2, "30 s / Seite", "oberes Bein angehoben"]],
  ["6", "hollow-hold", "Rückenlage, unterer Rücken in den Boden, Schultern und Beine leicht anheben", "45 s",
    [3, "15 s", "Knie gebeugt"], [3, "20 s", "Beine halb gestreckt"], [3, "30 s", "Beine und Arme lang"]],
  ["7", "stuetz-armheben", "Liegestützposition, abwechselnd einen Arm nach vorn heben, Hüfte bleibt ruhig", "45 s",
    [2, "6 / Seite", "Füße breit"], [3, "8 / Seite", "2 s halten"], [3, "10 / Seite", "Füße eng"]],
];
for (const p of [1, 2, 3]) {
  plan[`${p}C_home`] = home.map(([label, ex, cue, rest, ...phases]) => {
    const [sets, reps, note] = phases[p - 1];
    return i(label, ex, null, cue, sets, reps, "2–3", rest, KG, null, null, 0, note);
  });
}

// Warm-up / cool-down card (phase 0): [exercise, cue, dose, note]
export const warmup = [
  ["rudern", "Gesprächstempo, ca. 18–22 Schläge pro Minute, keine Intervalle", "5–10 min", null],
  ["knie-zur-wand", "Fuß ca. 10 cm vor der Wand, Knie über die Zehen zur Wand schieben, Ferse bleibt unten", "10 / Seite", "Sprunggelenk"],
  ["hueftwechsel", "Im Sitzen, beide Beine 90° gebeugt, Knie langsam von Seite zu Seite kippen", "8 Wechsel", "Hüfte"],
  ["worlds-greatest-stretch", "Tiefer Ausfallschritt, Ellbogen innen zum Fuß, dann Arm zur Decke aufdrehen", "4 / Seite", "Hüfte + Brustwirbelsäule"],
  ["katze-kuh", "Vierfüßlerstand, Rücken rund und hohl, danach Brustkorb seitlich aufdrehen", "je 6–8", "Wirbelsäule"],
  ["glute-bridge", "Rückenlage, über die Fersen Hüfte hoch, oben 2 s Gesäß anspannen", "10", "Gesäß aktivieren"],
  ["dead-bug", "Unterer Rücken bleibt am Boden, Arm und Gegenbein langsam strecken", "5 / Seite", "Rumpf aktivieren"],
  ["pogo-hops", "Kleine, schnelle Sprünge aus den Sprunggelenken, Knie fast gestreckt, leise", "2 × 10–15", "ab Phase 2, nur an Tag A"],
];
export const cooldown = [
  ["hueftbeuger-stretch", "Halb kniend, Gesäß anspannen, Becken aufrichten, Hüfte leicht nach vorn", "2 × 30–45 s / Seite", "gegen das Sitzen"],
  ["bws-rolle", "Rolle unter den oberen Rücken, Hände am Kopf, langsam über die Rolle strecken", "60 s", "Haltung"],
  ["wadenstretch", "Hinteres Bein gestreckt, Ferse am Boden; danach dasselbe mit leicht gebeugtem Knie", "je 30 s / Seite", "Wade + Achillessehne"],
  ["atmung", "Rückenlage, Füße an der Wand, 5 tiefe Bauchatemzüge mit langem Ausatmen", "1–2 min", "runterkommen"],
];
