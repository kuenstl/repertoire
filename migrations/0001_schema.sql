CREATE TABLE exercises (
  id        TEXT PRIMARY KEY,          -- slug, e.g. 'lh-kniebeuge'
  name      TEXT NOT NULL,
  video_url TEXT,
  image     TEXT,                      -- file name in /img
  step_kg   REAL NOT NULL DEFAULT 2    -- +/- step in the app
);

CREATE TABLE plan_items (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  phase       INTEGER NOT NULL,        -- 1..3; 0 = warm-up / cool-down card
  unit        TEXT NOT NULL,           -- A, B, C, C_home, warmup, cooldown
  pos         INTEGER NOT NULL,
  label       TEXT NOT NULL,           -- '1', '3a', ...
  exercise_id TEXT NOT NULL REFERENCES exercises(id),
  name        TEXT,                    -- display name if it differs from the exercise
  cue         TEXT,
  sets        INTEGER,
  reps        TEXT,
  rir         TEXT,
  rest        TEXT,
  target      TEXT,                    -- Richtwert as printed
  target_min  REAL,                    -- kg, NULL = bodyweight
  target_max  REAL,
  per_hand    INTEGER NOT NULL DEFAULT 0,  -- weight is per dumbbell (2 x ...)
  note        TEXT
);
CREATE INDEX plan_items_unit ON plan_items(phase, unit, pos);

CREATE TABLE sessions (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  date        TEXT NOT NULL,           -- YYYY-MM-DD
  week        INTEGER NOT NULL,
  phase       INTEGER NOT NULL,
  unit        TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'active',  -- active | done
  started_at  TEXT,
  finished_at TEXT,
  note        TEXT
);
CREATE INDEX sessions_week ON sessions(week, unit);

CREATE TABLE logs (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id   INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  plan_item_id INTEGER,
  exercise_id  TEXT NOT NULL REFERENCES exercises(id),
  status       TEXT NOT NULL,          -- done | skipped
  weight_kg    REAL,
  reps         TEXT,
  rir          TEXT,
  note         TEXT,
  created_at   TEXT NOT NULL
);
CREATE UNIQUE INDEX logs_item ON logs(session_id, plan_item_id);
CREATE INDEX logs_exercise ON logs(exercise_id, id);

CREATE TABLE state (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
