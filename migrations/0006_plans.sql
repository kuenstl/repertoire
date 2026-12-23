-- Several plans per user: one active, the others drafts or archived. A plan has its own phases, units and weeks (JSON, see Structure in public/rules.js).
-- Sessions keep the plan they were done with, so a new plan changes nothing in the history.
CREATE TABLE plans (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL REFERENCES users(id),
  status       TEXT NOT NULL,           -- draft | active | archived
  structure    TEXT,                    -- NULL = the original plan (ORIGINAL in public/rules.js)
  created_at   TEXT NOT NULL,
  activated_at TEXT
);
CREATE UNIQUE INDEX plans_active ON plans(user_id) WHERE status = 'active';
INSERT INTO plans (user_id, status, created_at, activated_at)
  SELECT id, 'active', created_at, created_at FROM users;

-- Items without a user stay the template for new users and belong to no plan.
ALTER TABLE plan_items ADD COLUMN plan_id INTEGER REFERENCES plans(id);
UPDATE plan_items SET plan_id = (SELECT p.id FROM plans p WHERE p.user_id = plan_items.user_id) WHERE user_id IS NOT NULL;
CREATE INDEX plan_items_plan ON plan_items(plan_id, phase, unit, pos);
ALTER TABLE sessions ADD COLUMN plan_id INTEGER REFERENCES plans(id);
UPDATE sessions SET plan_id = (SELECT p.id FROM plans p WHERE p.user_id = sessions.user_id);

-- Every set on its own: JSON [{"kg": 60, "reps": 10, "rir": 2}, ...]. weight_kg, reps and rir stay as the summary.
ALTER TABLE logs ADD COLUMN sets TEXT;

-- What an exercise added through MCP trains: JSON, see Traits in src/training.ts. The exercises that come with the app are described there.
ALTER TABLE exercises ADD COLUMN traits TEXT;
