// Minimal stateless MCP server (Streamable HTTP, JSON responses, tools only). Works on the owner's plan and history only.
import * as core from "./core";
import { HttpError, type Env } from "./core";
import * as plans from "./plans";
import * as training from "./training";

const PROTOCOL_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];
type Args = Record<string, unknown>;
interface Tool { name: string; description: string; inputSchema: object; run: (a: Args, env: Env) => Promise<unknown> }

const obj = (properties: object, required: string[] = []) => ({ type: "object", properties, required, additionalProperties: false });
const str = (description: string) => ({ type: "string", description });
const int = (description: string) => ({ type: "integer", description });
const numOrNull = (description: string) => ({ type: ["number", "null"], description });
const strOrNull = (description: string) => ({ type: ["string", "null"], description });
const list = (items: object, description: string) => ({ type: "array", items, description });
const UNIT = str("Unit id of the plan, e.g. A, B or C_home; see units in get_training_context");
const PLAN_ID = int("Plan id, see plans in get_training_context; default: the active plan");
const EQUIPMENT = { type: "string", enum: [...training.EQUIPMENT] };

const itemProps = {
  label: str("Row label on the card, e.g. '3a'; unique within the unit"),
  exercise_id: str("Exercise slug, see list_exercises"),
  name: strOrNull("Display name if it should differ from the exercise name (e.g. '… schwer')"),
  cue: strOrNull("Short technique cue shown in the app (German)"),
  sets: { type: ["integer", "null"], description: "Number of sets" },
  reps: strOrNull("Reps per set as text, e.g. '5–6', '8 / Seite', '20–30 s'"),
  rir: strOrNull("Reps in reserve, e.g. '2' or '2–3'"),
  rest: strOrNull("Rest between sets, e.g. '90 s'"),
  target: strOrNull("Target as shown, e.g. '2 × 14–20 kg' or 'Körpergewicht'"),
  target_min: numOrNull("Lower end of the target weight in kg (null = bodyweight)"),
  target_max: numOrNull("Upper end of the target weight in kg"),
  per_hand: { type: "integer", enum: [0, 1], description: "1 if the weight is per dumbbell (2 × …)" },
  note: strOrNull("Small note under the target, e.g. equipment"),
  pos: int("Position within the unit (1 = first); the other items shift, labels stay"),
};

const { pos: _pos, ...draftItemProps } = itemProps; // in a new plan the order of the list counts
const cardItems = (what: string) => list(obj({ exercise_id: str("Exercise slug"), reps: str("Amount, e.g. '10 / Seite'"), cue: str("Short cue (German)"), note: str("Note") }, ["exercise_id"]), `${what}; left out = taken over from the active plan`);
/** A whole plan, for create_plan and check_plan. */
const draftProps = {
  name: str("Short name shown in the app (German), e.g. 'Kraft Frühling'"),
  goal: str("What the plan is for, in one sentence"),
  pace: { type: "string", enum: ["sessions", "calendar"], description: "sessions (default): a week goes on until all its required units are done, so a missed training is not lost. calendar: weeks follow the calendar" },
  phases: list(obj({ name: str("Name (German)"), weeks: int("Length in weeks") }, ["weeks"]), "1 to 4 phases in order"),
  units: list(obj({
    id: str("A to F; '_home' for a variant at home, e.g. C_home"), name: str("Default 'Einheit A'"), day: int("Usual weekday, 0 = Monday to 6 = Sunday; leave out if it has none"),
    optional: { type: "boolean", description: "Not needed to finish a week" }, instead_of: str("Id of the unit this one can replace"),
    own_warmup: { type: "boolean", description: "The unit begins with its own warm-up (items with label 0, or 0a, 0b, …), so the common warm-up card is not shown with it" },
  }, ["id"]), "1 to 6 units of a week in order"),
  special_weeks: list(obj({ week: int("Plan week"), sets: { type: "number", description: "Share of the usual sets, 0.3 to 1" }, hint: str("Hint shown in that week (German)") }, ["week"]), "Lighter weeks: fewer sets, weight held. Optional"),
  items: list(obj({ phase: int("Phase, 1 = first"), unit: UNIT, ...draftItemProps, sets: int("Number of sets"), reps: str("Reps per set, e.g. '6–8', '8 / Seite', '20–30 s'") }, ["phase", "unit", "exercise_id", "sets", "reps"]),
    "All exercises in order, for every unit in every phase. Labels are numbered if left out; the target text follows from target_min / target_max if left out"),
  warmup: cardItems("Warm-up"),
  cooldown: cardItems("Cool-down"),
};
const DRAFT_REQUIRED = ["name", "phases", "units", "items"];
const SETS = list(obj({ weight_kg: numOrNull("Weight of this set"), reps: { type: "number", description: "Reps (or seconds / metres)" }, rir: numOrNull("Reps in reserve") }, ["reps"]), "Every set on its own, if known; replaces weight_kg, reps and rir");

const tools: Tool[] = [
  {
    name: "get_training_context",
    description: "Start here to judge a training or to make a new plan. In one answer: profile (goal, days, time, equipment, limits) and what is missing in it, the active plan with its planned sets per muscle, all plans, what was really trained (sets per muscle and week, skipped exercises, development and estimated one-repetition maximum of the lifts), the rules a good plan follows with their sources, and all exercises with pattern, equipment and trained muscles.",
    inputSchema: obj({ weeks: int("How many calendar weeks to look back, default 8, max 26") }),
    run: (a, env) => training.trainingContext(env.DB, core.OWNER, env, a.weeks === undefined ? 8 : Number(a.weeks)),
  },
  {
    name: "update_profile",
    description: "Store what a plan has to respect. Only the given fields change, null removes one. Ask the user; never guess limits or pain.",
    inputSchema: obj({
      goal: strOrNull("Main goal, e.g. 'Kraft in Kniebeuge und Kreuzheben, ausgewogene Muskulatur'"),
      days_per_week: { type: ["integer", "null"], description: "Realistic training days a week" },
      minutes_per_session: { type: ["integer", "null"], description: "Time per session without warm-up" },
      equipment: { type: ["array", "null"], items: EQUIPMENT, description: "What is available" },
      limits: strOrNull("Injuries, pain, exercises to avoid"),
      preferences: strOrNull("Likes, dislikes, anything else"),
    }),
    run: (a, env) => training.updateProfile(env.DB, core.OWNER, a),
  },
  {
    name: "check_plan",
    description: "Check a plan: sets per muscle and week, how often each movement comes up, missing movements, pulling against pushing, time per unit, jumps in reps between phases, and first weights compared with what was logged. Pass a draft to test it without storing it, or a plan_id; without both it checks the active plan. Findings are hints: fix them or explain to the user why not.",
    inputSchema: obj({ plan_id: PLAN_ID, draft: { ...obj(draftProps, DRAFT_REQUIRED), description: "A plan as for create_plan" } }),
    run: (a, env) => plans.checkAny(env.DB, core.OWNER, env, a),
  },
  {
    name: "create_plan",
    description: "Store a complete new plan as a draft and check it. The app and the current plan do not change. Afterwards show the plan and the findings to the user; single rows of the draft can be changed with update_plan_item, add_plan_item (with plan_id) and remove_plan_item.",
    inputSchema: obj(draftProps, DRAFT_REQUIRED),
    run: (a, env) => plans.createPlan(env.DB, core.OWNER, env, a),
  },
  {
    name: "activate_plan",
    description: "Switch the app to a plan. Only after the user has seen it and agreed. The plan before is archived with its history and can be activated again. Not possible while a training is running.",
    inputSchema: obj({ plan_id: int("Plan id"), week: int("Plan week to start in, default 1"), as_of_date: str("YYYY-MM-DD: a day in that week, e.g. next Monday; default today") }, ["plan_id"]),
    run: (a, env) => plans.activatePlan(env.DB, core.OWNER, env, a),
  },
  {
    name: "delete_plan",
    description: "Delete a draft. Active and archived plans cannot be deleted, because the history belongs to them.",
    inputSchema: obj({ plan_id: int("Plan id of a draft") }, ["plan_id"]),
    run: (a, env) => plans.deletePlan(env.DB, core.OWNER, a.plan_id),
  },
  {
    name: "get_status",
    description: "Current position in the active plan: today's date, week, phase, structure of the plan (phases, units, special weeks), units done this week, suggested next unit, the active session with its exercises (if any) and recent sessions.",
    inputSchema: obj({}),
    run: (_a, env) => core.status(env.DB, core.OWNER, env),
  },
  {
    name: "get_plan",
    description: "Plan items (exercises with sets, reps, RIR, rest, target weight, current weight = last logged weight) of the active plan or of plan_id, optionally filtered by phase (1 = first; 0 = warm-up/cool-down card) and unit. Each item has an id used by update_plan_item / remove_plan_item.",
    inputSchema: obj({ plan_id: PLAN_ID, phase: int("Phase, 0 = warm-up and cool-down"), unit: str("Unit id, warmup or cooldown") }),
    run: (a, env) => core.getPlan(env.DB, core.OWNER, a.phase === undefined ? undefined : Number(a.phase), a.unit === undefined ? undefined : String(a.unit), a.plan_id === undefined ? undefined : Number(a.plan_id)),
  },
  {
    name: "list_exercises",
    description: "All exercises with id (slug), name, image file, weight step and traits (pattern, equipment, trained muscles: 1 = full, 0.5 = helping).",
    inputSchema: obj({}),
    run: (_a, env) => training.catalogue(env.DB),
  },
  {
    name: "get_history",
    description: "Logged exercises, newest first: date, week, unit, weight, reps, RIR, status, and every set on its own where it was logged that way. Filter by exercise_id to see the progression of one exercise.",
    inputSchema: obj({ exercise_id: str("Exercise slug"), limit: int("Max rows, default 20, max 200") }),
    run: (a, env) => core.history(env.DB, core.OWNER, a.exercise_id === undefined ? undefined : String(a.exercise_id), a.limit === undefined ? 20 : Number(a.limit)),
  },
  {
    name: "set_week",
    description: "Set which week of the active plan the current calendar week is. The phase follows from the week. Use as_of_date to say that a past/future date fell in that week.",
    inputSchema: obj({ week: int("Plan week, 1 = first"), as_of_date: str("YYYY-MM-DD, defaults to today") }, ["week"]),
    run: (a, env) => core.setWeek(env.DB, core.OWNER, env, Number(a.week), a.as_of_date ? String(a.as_of_date) : core.today(env)),
  },
  {
    name: "log_session",
    description: "Record a completed training session after the fact, e.g. from a photo of a filled-in training card. Entries refer to plan items by card label (preferred) or exercise_id. A session with the same date and unit is replaced, including one still active in the app, so corrections are safe to re-send. The last logged weight per exercise becomes the 'current weight' in the app.",
    inputSchema: obj({
      date: str("Training date YYYY-MM-DD"),
      unit: UNIT,
      week: int("Plan week; defaults to the week derived from the date; required if that is not known"),
      plan_id: PLAN_ID,
      note: str("Optional note for the session"),
      entries: {
        type: "array",
        items: obj({
          label: str("Card label, e.g. '1' or '4a'"),
          exercise_id: str("Alternative to label"),
          status: { type: "string", enum: ["done", "skipped"], description: "Default done" },
          weight_kg: numOrNull("Weight used (per dumbbell where the plan says 2 × …); null for bodyweight"),
          reps: strOrNull("Reps achieved per set, e.g. '6,6,5'"),
          rir: strOrNull("Reps in reserve after the last set"),
          sets: SETS,
          note: strOrNull("Note"),
        }),
      },
    }, ["date", "unit", "entries"]),
    run: (a, env) => core.backfillSession(env.DB, core.OWNER, a as never),
  },
  {
    name: "delete_session",
    description: "Delete a session and its logs (see get_status / get_history for ids).",
    inputSchema: obj({ session_id: int("Session id") }, ["session_id"]),
    run: (a, env) => core.deleteSession(env.DB, core.OWNER, Number(a.session_id)),
  },
  {
    name: "update_plan_item",
    description: "Change a plan item: sets, reps, RIR, rest, target weight, cue, note, exercise or position. Only the given fields change.",
    inputSchema: obj({ id: int("Plan item id from get_plan"), ...itemProps }, ["id"]),
    run: (a, env) => core.updatePlanItem(env.DB, core.OWNER, a),
  },
  {
    name: "add_plan_item",
    description: "Add an exercise to a unit of a phase. Create the exercise first with upsert_exercise if it does not exist. Without pos it is appended.",
    inputSchema: obj({ plan_id: PLAN_ID, phase: int("Phase, 1 = first"), unit: UNIT, ...itemProps }, ["phase", "unit", "exercise_id"]),
    run: (a, env) => core.addPlanItem(env.DB, core.OWNER, a),
  },
  {
    name: "remove_plan_item",
    description: "Remove a plan item from the plan. Logged history of the exercise is kept.",
    inputSchema: obj({ id: int("Plan item id from get_plan") }, ["id"]),
    run: (a, env) => core.removePlanItem(env.DB, core.OWNER, Number(a.id)),
  },
  {
    name: "upsert_exercise",
    description: "Create an exercise or change its name, image or weight step. The exercise list is shared with the other users of the app. Images are file names under /img (see list_exercises for existing ones); the technique view, the moving figure and the muscle group in the app come with the image. For an exercise without one of these images also give traits, so that it counts in check_plan.",
    inputSchema: obj({
      id: str("Slug: a-z, 0-9, -"),
      name: str("Display name (German)"),
      image: strOrNull("Image file name, e.g. 'hip-thrust.svg'"),
      step_kg: { type: "number", description: "Step for the +/- buttons in kg" },
      traits: obj({
        pattern: { type: "string", enum: [...training.PATTERNS] }, equipment: list(EQUIPMENT, "What it needs"),
        muscles: { type: "object", description: `1 = trained in full, 0.5 = helping; muscles: ${training.MUSCLES.join(", ")}`, additionalProperties: { type: "number" } },
      }, ["pattern", "muscles"]),
    }, ["id"]),
    run: (a, env) => core.upsertExercise(env.DB, a, a.traits ? training.traitsJson(a.traits as Args) : undefined),
  },
];

const INSTRUCTIONS =
  "Personal strength training (texts in the app are German). Planning and reviewing happens here; the app is for doing the training and logging it. " +
  "New plan: 1. get_training_context. 2. Ask the user for what is missing in the profile and store it with update_profile. 3. Write the plan by the guide in the context and by what was really trained, and test it with check_plan. " +
  "4. create_plan stores it as a draft; show it with the findings and what is uncertain. 5. activate_plan only after the user agrees. " +
  "Review: get_training_context, then say what goes well, what is skipped and what to change. Small changes: update_plan_item, add_plan_item, remove_plan_item. " +
  "Past sessions: log_session; week: set_week. Weights are kg; for '2 × …' items the weight is per dumbbell.";

interface RpcRequest { jsonrpc?: string; id?: string | number | null; method?: string; params?: Args }

async function dispatch(msg: RpcRequest, env: Env): Promise<object | null> {
  const isNotification = msg.id === undefined || msg.id === null;
  const reply = (result: unknown) => ({ jsonrpc: "2.0", id: msg.id, result });
  const fail = (code: number, message: string) => ({ jsonrpc: "2.0", id: msg.id ?? null, error: { code, message } });
  if (msg.jsonrpc !== "2.0" || typeof msg.method !== "string") return fail(-32600, "Invalid Request");
  if (isNotification) return null;
  switch (msg.method) {
    case "initialize": {
      const wanted = String(msg.params?.protocolVersion ?? "");
      return reply({
        protocolVersion: PROTOCOL_VERSIONS.includes(wanted) ? wanted : PROTOCOL_VERSIONS[0],
        capabilities: { tools: {} },
        serverInfo: { name: "repertoire", title: "Trainingsplan", version: "2.0.0" },
        instructions: INSTRUCTIONS,
      });
    }
    case "ping":
      return reply({});
    case "tools/list":
      return reply({ tools: tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })) });
    case "tools/call": {
      const tool = tools.find((t) => t.name === msg.params?.name);
      if (!tool) return fail(-32602, `Unknown tool: ${msg.params?.name}`);
      try {
        const result = await tool.run((msg.params?.arguments as Args) ?? {}, env);
        return reply({ content: [{ type: "text", text: JSON.stringify(result) }] });
      } catch (e) {
        if (!(e instanceof HttpError)) console.error(e);
        return reply({ content: [{ type: "text", text: e instanceof HttpError ? e.message : "internal error" }], isError: true });
      }
    }
    default:
      return fail(-32601, `Method not found: ${msg.method}`);
  }
}

export async function handleMcp(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { allow: "POST" } });
  const headers = { "content-type": "application/json", "cache-control": "no-store" };
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return new Response(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }), { status: 400, headers });
  }
  if (Array.isArray(payload)) {
    const out = (await Promise.all(payload.map((m) => dispatch(m as RpcRequest, env)))).filter(Boolean);
    return out.length ? new Response(JSON.stringify(out), { headers }) : new Response(null, { status: 202 });
  }
  const out = await dispatch((payload ?? {}) as RpcRequest, env);
  return out ? new Response(JSON.stringify(out), { headers }) : new Response(null, { status: 202 });
}
