-- Four dumbbell exercises for the shared list. No plan changes: plan items belong to the users.
-- If one of these ids was already created through MCP, its name and weight step stay and it only gets the pictogram.
INSERT INTO exercises (id, name, image, step_kg) VALUES
  ('kh-snatch', 'KH-Snatch einarmig', 'kh-snatch.svg', 2),
  ('gorilla-row', 'Gorilla Row', 'gorilla-row.svg', 2),
  ('arnold-press', 'Arnold Press', 'arnold-press.svg', 1),
  ('holzhacker', 'Holzhacker', 'holzhacker.svg', 1)
ON CONFLICT(id) DO UPDATE SET image = excluded.image;
