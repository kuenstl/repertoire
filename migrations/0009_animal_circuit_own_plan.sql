-- 0008 gave the "Tier-Zirkel" only to plans that still had the original shape. A 12-week plan that had already got a unit of its own (here: D, "Rudern & Kurzhanteln")
-- was left out. There it becomes unit E; everything else in the plan stays as it is.
INSERT INTO plan_items (user_id, plan_id, phase, unit, pos, label, exercise_id, name, cue, sets, reps, rir, rest, target, note)
  SELECT p.user_id, p.id, i.phase, 'E', i.pos, i.label, i.exercise_id, i.name, i.cue, i.sets, i.reps, i.rir, i.rest, i.target, i.note
    FROM plans p JOIN plan_items i ON i.user_id IS NULL AND i.unit = 'D'
   WHERE p.structure ->> '$.name' = '12-Wochen-Plan' AND json_array_length(p.structure, '$.phases') = 3
     AND NOT EXISTS (SELECT 1 FROM json_each(p.structure, '$.units') u WHERE u.value ->> 'id' = 'E' OR u.value ->> 'name' = 'Tier-Zirkel')
   ORDER BY p.id, i.phase, i.pos;
UPDATE plans SET structure = json_insert(structure, '$.units[#]', json('{"id":"E","name":"Tier-Zirkel","day":6,"instead_of":"C","own_warmup":true}'))
 WHERE structure ->> '$.name' = '12-Wochen-Plan' AND json_array_length(structure, '$.phases') = 3
   AND NOT EXISTS (SELECT 1 FROM json_each(structure, '$.units') u WHERE u.value ->> 'id' = 'E' OR u.value ->> 'name' = 'Tier-Zirkel');
