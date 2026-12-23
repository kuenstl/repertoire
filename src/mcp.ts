// Minimal stateless MCP server (Streamable HTTP, JSON responses, tools only). Works on the owner's plan and history only.
import * as core from "./core";
import { HttpError, type Env } from "./core";

const PROTOCOL_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];
type Args = Record<string, unknown>;
interface Tool { name: string; description: string; inputSchema: object; run: (a: Args, env: Env) => Promise<unknown> }

const obj = (properties: object, required: string[] = []) => ({ type: "object", properties, required, additionalProperties: false });
const str = (description: string) => ({ type: "string", description });
const int = (description: string) => ({ type: "integer", description });
const numOrNull = (description: string) => ({ type: ["number", "null"], description });
const strOrNull = (description: string) => ({ type: ["string", "null"], description });
const UNIT = { type: "string", enum: ["A", "B", "C", "C_home"], description: "Training unit: A (Tuesday), B (Thursday), C (Sunday), C_home (Sunday at home)" };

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

const tools: Tool[] = [
  {
    name: "get_status",
    description: "Current position in the 12-week strength plan: today's date, week (1–12), phase, units done this week, suggested next unit, the active session with its exercises (if any) and recent sessions.",
    inputSchema: obj({}),
    run: (_a, env) => core.status(env.DB, core.OWNER, env),
  },
  {
    name: "get_plan",
    description: "Plan items (exercises with sets, reps, RIR, rest, target weight, current weight = last logged weight) optionally filtered by phase (1–3; 0 = warm-up/cool-down card) and unit. Each item has an id used by update_plan_item / remove_plan_item.",
    inputSchema: obj({ phase: int("Phase 0–3"), unit: str("A, B, C, C_home, warmup or cooldown") }),
    run: (a, env) => core.getPlan(env.DB, core.OWNER, a.phase === undefined ? undefined : Number(a.phase), a.unit === undefined ? undefined : String(a.unit)),
  },
  {
    name: "list_exercises",
    description: "All exercises with id (slug), name, image file and weight step.",
    inputSchema: obj({}),
    run: (_a, env) => core.listExercises(env.DB),
  },
  {
    name: "get_history",
    description: "Logged exercises, newest first: date, week, unit, weight, reps, RIR, status. Filter by exercise_id to see the progression of one exercise.",
    inputSchema: obj({ exercise_id: str("Exercise slug"), limit: int("Max rows, default 20, max 200") }),
    run: (a, env) => core.history(env.DB, core.OWNER, a.exercise_id === undefined ? undefined : String(a.exercise_id), a.limit === undefined ? 20 : Number(a.limit)),
  },
  {
    name: "set_week",
    description: "Set which plan week (1–12) the current calendar week is. Phases follow from the week: 1–4 phase 1, 5–8 phase 2, 9–12 phase 3. Use as_of_date to say that a past/future date fell in that week.",
    inputSchema: obj({ week: int("Plan week 1–12"), as_of_date: str("YYYY-MM-DD, defaults to today") }, ["week"]),
    run: (a, env) => core.setWeek(env.DB, core.OWNER, Number(a.week), a.as_of_date ? String(a.as_of_date) : core.today(env)),
  },
  {
    name: "log_session",
    description: "Record a completed training session after the fact, e.g. from a photo of a filled-in training card. Entries refer to plan items by card label (preferred) or exercise_id. A session with the same date and unit is replaced, including one still active in the app, so corrections are safe to re-send. The last logged weight per exercise becomes the 'current weight' in the app.",
    inputSchema: obj({
      date: str("Training date YYYY-MM-DD"),
      unit: UNIT,
      week: int("Plan week 1–12; defaults to the week derived from the date; required if the date is outside the current 12-week block or no start date is set"),
      note: str("Optional note for the session"),
      entries: {
        type: "array",
        items: obj({
          label: str("Card label, e.g. '1' or '4a'"),
          exercise_id: str("Alternative to label"),
          status: { type: "string", enum: ["done", "skipped"], description: "Default done" },
          weight_kg: numOrNull("Weight used (per dumbbell where the plan says 2 × …); null for bodyweight"),
          reps: strOrNull("Reps achieved, e.g. '6,6,5'"),
          rir: strOrNull("Reps in reserve"),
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
    inputSchema: obj({ phase: int("Phase 1–3"), unit: UNIT, ...itemProps }, ["phase", "unit", "exercise_id"]),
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
    description: "Create an exercise or change its name, image or weight step. The exercise list is shared with the other users of the app. Images are file names under /img (see list_exercises for existing ones); the technique view, the moving figure and the muscle group in the app come with the image.",
    inputSchema: obj({
      id: str("Slug: a-z, 0-9, -"),
      name: str("Display name (German)"),
      image: strOrNull("Image file name, e.g. 'hip-thrust.svg'"),
      step_kg: { type: "number", description: "Step for the +/- buttons in kg" },
    }, ["id"]),
    run: (a, env) => core.upsertExercise(env.DB, a),
  },
];

const INSTRUCTIONS =
  "Personal 12-week strength plan (3 phases × units A/B/C, German). Read with get_status / get_plan / get_history. " +
  "Adapt the plan with update_plan_item, add_plan_item, remove_plan_item, upsert_exercise. " +
  "Backfill past sessions with log_session and set the current week with set_week. Weights are kg; for '2 × …' items the weight is per dumbbell.";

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
        serverInfo: { name: "repertoire", title: "Trainingsplan", version: "1.0.0" },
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
