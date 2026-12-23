-- Fourteen further exercises for the shared list. No plan changes: plan items belong to the users and are added through MCP.
-- If one of these ids was already created through MCP, its name and weight step stay and it only gets the pictogram.
INSERT INTO exercises (id, name, image, step_kg) VALUES
  ('reverse-lunge', 'Reverse Lunge', 'reverse-lunge.svg', 2),
  ('seitausfallschritt', 'Seitausfallschritt', 'seitausfallschritt.svg', 4),
  ('beinbeuger-handtuch', 'Beinbeuger mit Handtuch', 'beinbeuger-handtuch.svg', 1),
  ('pallof-press', 'Pallof Press', 'pallof-press.svg', 1),
  ('squat-jump-landung', 'Squat Jump mit Landung', 'squat-jump-landung.svg', 1),
  ('band-pull-apart', 'Band Pull-Apart', 'band-pull-apart.svg', 1),
  ('aussenrotation-band', 'Außenrotation mit Band', 'aussenrotation-band.svg', 1),
  ('tibialis-wand', 'Tibialis-Heben an der Wand', 'tibialis-wand.svg', 1),
  ('hueftabduktion-seitlage', 'Hüftabduktion in Seitlage', 'hueftabduktion-seitlage.svg', 1),
  ('dead-hang', 'Dead Hang', 'dead-hang.svg', 1),
  ('farmers-walk', 'Farmer’s Walk', 'farmers-walk.svg', 2),
  ('adduktoren-rockback', 'Adduktoren-Rockback', 'adduktoren-rockback.svg', 1),
  ('nordic-curl', 'Nordic Curl', 'nordic-curl.svg', 1),
  ('turkish-get-up', 'Turkish Get-up', 'turkish-get-up.svg', 4)
ON CONFLICT(id) DO UPDATE SET image = excluded.image;
