-- One plan, one history and one start date per user. Exercises stay a shared catalogue.
CREATE TABLE users (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  email      TEXT UNIQUE,              -- lower case; NULL for the owner, who is matched by the secret OWNER_EMAIL
  created_at TEXT NOT NULL
);
-- User 1 is the owner: everything recorded so far, and what the MCP endpoint reads and changes.
INSERT INTO users (id, email, created_at) VALUES (1, NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));

-- plan_items without a user are the template a new user's plan is copied from: the plan as seeded.
ALTER TABLE plan_items ADD COLUMN user_id INTEGER REFERENCES users(id);
UPDATE plan_items SET user_id = 1;
INSERT INTO plan_items (user_id, phase, unit, pos, label, exercise_id, name, cue, sets, reps, rir, rest, target, target_min, target_max, per_hand, note)
  SELECT NULL, phase, unit, pos, label, exercise_id, name, cue, sets, reps, rir, rest, target, target_min, target_max, per_hand, note
    FROM plan_items WHERE user_id = 1 ORDER BY id;
DROP INDEX plan_items_unit;
CREATE INDEX plan_items_unit ON plan_items(user_id, phase, unit, pos);

-- Logs belong to the user of their session.
ALTER TABLE sessions ADD COLUMN user_id INTEGER REFERENCES users(id);
UPDATE sessions SET user_id = 1;
DROP INDEX sessions_week;
CREATE INDEX sessions_user ON sessions(user_id, date);

CREATE TABLE user_state (
  user_id INTEGER NOT NULL REFERENCES users(id),
  key     TEXT NOT NULL,
  value   TEXT NOT NULL,
  PRIMARY KEY (user_id, key)
);
INSERT INTO user_state (user_id, key, value) SELECT 1, key, value FROM state;
DROP TABLE state;
ALTER TABLE user_state RENAME TO state;
