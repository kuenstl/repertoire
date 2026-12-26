-- "Tier-Zirkel" (unit D of the original plan, see ORIGINAL in public/rules.js): a second way to do unit C at home, with skills, an animal circuit and a game.
-- "C zuhause" stays as it is. If one of these exercises was already created through MCP, its name and weight step stay and it only gets the pictogram.
INSERT INTO exercises (id, name, image, step_kg) VALUES
  ('handgelenk-vorbereitung', 'Handgelenk-Vorbereitung', 'handgelenk-vorbereitung.svg', 1),
  ('kraehe', 'Krähe', 'kraehe.svg', 1),
  ('wand-pike-liegestuetz', 'Wand-Pike-Liegestütz', 'wand-pike-liegestuetz.svg', 1),
  ('wandlauf', 'Wandlauf', 'wandlauf.svg', 1),
  ('spiderman-liegestuetz', 'Spiderman-Liegestütz', 'spiderman-liegestuetz.svg', 1),
  ('archer-liegestuetz', 'Archer-Liegestütz', 'archer-liegestuetz.svg', 1),
  ('krabben-reach', 'Krabben-Reach', 'krabben-reach.svg', 1),
  ('baerenstand', 'Bärenstand', 'baerenstand.svg', 1),
  ('baerengang', 'Bärengang', 'baerengang.svg', 1),
  ('back-widow', 'Back Widow', 'back-widow.svg', 1),
  ('bauchlage-schwimmer', 'Bauchlage-Schwimmer', 'bauchlage-schwimmer.svg', 1),
  ('boden-leiter', 'Boden-Leiter (Spiel)', 'boden-leiter.svg', 1)
ON CONFLICT(id) DO UPDATE SET image = excluded.image;

-- The template for new users.
INSERT INTO plan_items (phase, unit, pos, label, exercise_id, name, cue, sets, reps, rir, rest, target, note) VALUES
  (1, 'D', 1, '0a', 'handgelenk-vorbereitung', NULL, 'Finger weit, Hände flach, langsam vor- und zurückwippen, nie in den Schmerz', 1, '60–90 s', NULL, NULL, 'Körpergewicht', NULL),
  (1, 'D', 2, '0b', 'worlds-greatest-stretch', NULL, 'Hinteres Knie lang, Ellbogen Richtung Boden, dann den Arm zur Decke drehen', 1, '3 / Seite', NULL, NULL, 'Körpergewicht', NULL),
  (1, 'D', 3, '1', 'kraehe', 'Krähe, Vorstufe', 'Knie hoch an die Oberarme, Blick nach vorn, Fingerspitzen bremsen', 5, '10–20 s', 'nie bis zum Versagen', '45–60 s', 'Körpergewicht', 'Zehen bleiben am Boden'),
  (1, 'D', 4, '2', 'pike-liegestuetz', NULL, 'Hüfte hoch, Kopf vor die Hände senken, Ellbogen schräg nach hinten', 3, '5–8', '2', '90 s', 'Körpergewicht', NULL),
  (1, 'D', 5, '3a', 'liegestuetz', NULL, 'Zirkel: je ein Satz 3a, 3b und 3c, dann von vorn. Körper ein Brett, Ellbogen etwa 45°, Brust bis knapp über den Boden', 3, '8–12', '1–2', '15 s', 'Körpergewicht', NULL),
  (1, 'D', 6, '3b', 'krabben-reach', NULL, 'Fersen drücken, Po hoch, Hand über den Kopf, Blick folgt der Hand', 3, '4 / Seite', '2–3', '15 s', 'Körpergewicht', NULL),
  (1, 'D', 7, '3c', 'baerenstand', NULL, 'Knie zwei Zentimeter schweben lassen, Rücken flach wie ein Tisch', 3, '20–30 s', '2', '90 s', 'Körpergewicht', 'abwechselnd Hand oder Fuß 2 s heben'),
  (1, 'D', 8, '4a', 'back-widow', NULL, 'Ellbogen in den Boden drücken, Schulterblätter zusammen, Brust zur Decke', 2, '6–8', '2', '30 s', 'Körpergewicht', '2 s halten'),
  (1, 'D', 9, '4b', 'bauchlage-schwimmer', NULL, 'Stirn auf die Matte, Daumen hoch, Hände schweben, Schulterblätter nach unten', 2, '6', '2', '60 s', 'Körpergewicht', 'langsam'),
  (1, 'D', 10, '5', 'einbeiniges-rdl-kg', NULL, 'Hüfte nach hinten schieben, Becken gerade, Standknie leicht gebeugt', 3, '8 / Seite', '2–3', '45 s', 'Körpergewicht', 'ruhig'),
  (1, 'D', 11, '6', 'boden-leiter', NULL, 'Sprosse 1 = 1 Hollow-Rock + 1 Hüftheben im Seitstütz je Seite, dann 2 + 2, 3 + 3 … bis die Zeit um ist. Letzte volle Sprosse unten eintragen und nächstes Mal schlagen.', 1, '5 min', '1–2', NULL, 'Körpergewicht', NULL),
  (2, 'D', 1, '0a', 'handgelenk-vorbereitung', NULL, 'Finger weit, Hände flach, langsam vor- und zurückwippen, nie in den Schmerz', 1, '60–90 s', NULL, NULL, 'Körpergewicht', NULL),
  (2, 'D', 2, '0b', 'worlds-greatest-stretch', NULL, 'Hinteres Knie lang, Ellbogen Richtung Boden, dann den Arm zur Decke drehen', 1, '3 / Seite', NULL, NULL, 'Körpergewicht', NULL),
  (2, 'D', 3, '1', 'kraehe', NULL, 'Knie hoch an die Oberarme, Blick nach vorn, Fingerspitzen bremsen', 5, '3–10 s', 'nie bis zum Versagen', '45–60 s', 'Körpergewicht', 'Ziel: 10 s ruhig'),
  (2, 'D', 4, '2', 'wand-pike-liegestuetz', NULL, 'Füße an die Wand, Hüfte über die Schultern, Kopf vor die Hände', 3, '3–6', '2', '90 s', 'Körpergewicht', NULL),
  (2, 'D', 5, '3a', 'spiderman-liegestuetz', NULL, 'Zirkel: je ein Satz 3a, 3b und 3c, dann von vorn. Beim Absenken Knie zum Ellbogen, Hüfte bleibt tief und ruhig', 3, '6–10', '1–2', '15 s', 'Körpergewicht', 'Knie im Wechsel'),
  (2, 'D', 6, '3b', 'krabben-reach', NULL, 'Fersen drücken, Po hoch, Hand über den Kopf, Blick folgt der Hand', 3, '5 / Seite', '2–3', '15 s', 'Körpergewicht', '2 s halten'),
  (2, 'D', 7, '3c', 'baerengang', NULL, 'Gegenhand und Gegenfuß gleichzeitig, kleine leise Schritte, Knie tief', 3, '8', '2', '90 s', 'Körpergewicht', '4 Schritte vor, 4 zurück'),
  (2, 'D', 8, '4a', 'back-widow', NULL, 'Ellbogen in den Boden drücken, Schulterblätter zusammen, Brust zur Decke', 3, '6–8', '2', '30 s', 'Körpergewicht', '3 s halten'),
  (2, 'D', 9, '4b', 'bauchlage-schwimmer', NULL, 'Stirn auf die Matte, Daumen hoch, Hände schweben, Schulterblätter nach unten', 3, '6', '2', '60 s', 'Körpergewicht', '2 s oben halten'),
  (2, 'D', 10, '5', 'einbeiniges-rdl-kg', NULL, 'Hüfte nach hinten schieben, Becken gerade, Standknie leicht gebeugt', 3, '8 / Seite', '2–3', '45 s', 'Körpergewicht', '2 s Pause unten'),
  (2, 'D', 11, '6', 'boden-leiter', NULL, 'Sprosse 1 = 1 Hollow-Rock + 1 Hüftheben im Seitstütz je Seite, dann 2 + 2, 3 + 3 … bis die Zeit um ist. Letzte volle Sprosse unten eintragen und nächstes Mal schlagen. In Woche 8 stattdessen 2–3 min locker krabbeln.', 1, '6 min', '1–2', NULL, 'Körpergewicht', NULL),
  (3, 'D', 1, '0a', 'handgelenk-vorbereitung', NULL, 'Finger weit, Hände flach, langsam vor- und zurückwippen, nie in den Schmerz', 1, '60–90 s', NULL, NULL, 'Körpergewicht', NULL),
  (3, 'D', 2, '0b', 'worlds-greatest-stretch', NULL, 'Hinteres Knie lang, Ellbogen Richtung Boden, dann den Arm zur Decke drehen', 1, '3 / Seite', NULL, NULL, 'Körpergewicht', NULL),
  (3, 'D', 3, '1', 'kraehe', NULL, 'Knie hoch an die Oberarme, Blick nach vorn, Fingerspitzen bremsen', 5, '10–20 s', 'nie bis zum Versagen', '45–60 s', 'Körpergewicht', 'Ziel: 20 s ruhig'),
  (3, 'D', 4, '2', 'wandlauf', NULL, 'Kleine Schritte, Bauch und Po fest, Hände nah zur Wand wandern', 3, '2', '2', '90 s', 'Körpergewicht', 'beim 2. Mal oben 10–30 s halten'),
  (3, 'D', 5, '3a', 'archer-liegestuetz', NULL, 'Zirkel: je ein Satz 3a, 3b und 3c, dann von vorn. Gewicht zur Beugeseite schieben, der andere Arm bleibt fast gestreckt', 3, '3–6 / Seite', '1–2', '15 s', 'Körpergewicht', NULL),
  (3, 'D', 6, '3b', 'krabben-reach', NULL, 'Fersen drücken, Po hoch, Hand über den Kopf, Blick folgt der Hand', 3, '6 / Seite', '2–3', '15 s', 'Körpergewicht', '3 s halten'),
  (3, 'D', 7, '3c', 'baerengang', NULL, 'Gegenhand und Gegenfuß gleichzeitig, kleine leise Schritte, Knie tief', 3, '30 s', '2', '90 s', 'Körpergewicht', 'vor, zurück und seitlich'),
  (3, 'D', 8, '4a', 'back-widow', NULL, 'Ellbogen in den Boden drücken, Schulterblätter zusammen, Brust zur Decke', 3, '8–10', '2', '30 s', 'Körpergewicht', '3 s halten, Beine gestreckt'),
  (3, 'D', 9, '4b', 'bauchlage-schwimmer', NULL, 'Stirn auf die Matte, Daumen hoch, Hände schweben, Schulterblätter nach unten', 3, '8', '2', '60 s', 'Körpergewicht', '3 s halten, Brust leicht heben'),
  (3, 'D', 10, '5', 'einbeiniges-rdl-kg', NULL, 'Hüfte nach hinten schieben, Becken gerade, Standknie leicht gebeugt', 3, '10 / Seite', '2–3', '45 s', 'Körpergewicht', '3 s ab'),
  (3, 'D', 11, '6', 'boden-leiter', NULL, 'Sprosse 1 = 1 Hollow-Rock + 1 Hüftheben im Seitstütz je Seite, dann 2 + 2, 3 + 3 … bis die Zeit um ist. Letzte volle Sprosse unten eintragen und nächstes Mal schlagen. In Woche 12 stattdessen 2–3 min locker krabbeln.', 1, '7 min', '1–2', NULL, 'Körpergewicht', NULL);

-- Everybody whose plan has the shape of the original one, active or archived. Plans made through MCP have units of their own.
INSERT INTO plan_items (user_id, plan_id, phase, unit, pos, label, exercise_id, name, cue, sets, reps, rir, rest, target, note)
  SELECT p.user_id, p.id, i.phase, i.unit, i.pos, i.label, i.exercise_id, i.name, i.cue, i.sets, i.reps, i.rir, i.rest, i.target, i.note
    FROM plans p JOIN plan_items i ON i.user_id IS NULL AND i.unit = 'D'
   WHERE p.structure IS NULL ORDER BY p.id, i.phase, i.pos;
