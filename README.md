# repertoire – Trainingsplan

Phone-friendly web app for doing and logging strength training. Plans are made and reviewed by talking to Claude, through an
MCP endpoint. It starts with a 12-week winter plan (3 phases × units A / B / C, plus "C zuhause", the "Tier-Zirkel" and the warm-up / cool-down card). Runs on Cloudflare's free tier: one Worker, one D1 database,
static assets. No framework, no frontend build.

## What it does

- **Heute** – current week and phase, the units of the plan, the suggested one marked "dran", how many of the week's
  required units are done, hints in special weeks (12-week plan: 4, 8, 12). **Einheit … starten** stays at
  the bottom of the screen; a unit started by mistake can be swapped until something is logged. **Woche ändern** saves only with
  "übernehmen". Past units open with everything that was logged; the latest one can be reopened. There is no tab bar: **Nachschlagen**,
  below the exercises, leads to the plan and to all exercises, and a bar at the bottom of those pages leads back.
- **Training** – one exercise at a time: pictogram, sets × reps, target, RIR, rest, cue and what was done last time.
  The sets, the weight (± steps, preset to the last one) and **Erledigt** stay at the bottom of the screen. Optional: tap a set when it is
  done (again for one rep less), which stores it with the weight shown and starts the rest clock (it counts down, then says "Bereit"); one more tap for the
  reps that would still have been possible (RIR); **Überspringen**. Changing the weight applies to the sets that follow. The first main exercise shows its
  warm-up sets in kg. Lighter weeks show the reduced sets. Every entry can be undone; unsaved input and the exercise on screen
  survive looking something up and closing the app, and everything works without a connection. **Übersicht** lists the exercises of
  the unit and has the cool-down, "Wann steigern?", **Nachschlagen** and the past units. The rest clock stays visible there and on
  the pages opened from it.
- **Worauf achten** – technique view per exercise (button in the training, or tap an exercise in the lists):
  a figure repeats the whole movement. Tap a technique point and it shows only that one, over and over: the typical mistake in red
  where there is one, then the correct form, with stance / grip width seen from above. It stays in view while you read on.
  Paused, it shows all points numbered on the body; with "reduce motion" set on the phone it starts that way.
  Below: what the plan says about it, a common mistake with its fix, an easier variant and when to stop.
- **Plan** – one unit at a time, opening on the running or the next one: phases with their weeks and deload, done units ticked, warm-up, targets
  and (in the current phase) last weights. Tapping an exercise opens the technique view
  with what the card says about it (cue, note, reserve, rest), and "Vorige" / "Nächste" lead through the unit.
- **Übungen** – all exercises by muscle group, with what they train and a one-sentence summary; a tap opens the technique view.
- **Installable and offline** – add it to the home screen. After the first visit it opens without a connection, and a whole
  training can be done that way; entries are sent when the phone is online again. The moving figures are drawn on the phone, so they work offline too.
- **MCP** at `/mcp/<MCP_TOKEN>` – look at what was trained, make, check and activate plans, change single
  exercises, set the current week, log past sessions. Works on the owner's plan only.
- **Users** – everyone Cloudflare Access lets in has their own plan, week and history. Nobody sees anybody else's.
- **Demo** – a public copy without login (`repertoire-demo`), with its own database and invented training.

## Users

| | Owner | Friends | Demo |
| --- | --- | --- | --- |
| Login | Access, e-mail = secret `OWNER_EMAIL` | Access, any other allowed e-mail | none |
| Plan | user 1, changed through MCP | copy of the original plan, made at the first login | original plan |
| History | own | own | sample data, shared by all visitors, reset on the first request of each day |

- **Add a friend:** add the e-mail address to the Allow policy of the Access application. The first login creates the user.
- **Remove a friend:** take the address out of the policy. The data stays in the database.
- Friends start from the plan as seeded, not from the owner's adapted one: `plan_items` without a user are that template.
- Exercises (name, picture, weight step) are one shared list, so changing one through MCP changes it for everybody.

## Layout

| Path | |
| --- | --- |
| `src/index.ts` | Router |
| `src/users.ts` | Who is asking: login → user, creates new users |
| `src/demo.ts` | Sample history and daily reset of the demo |
| `src/core.ts` | Week logic, plan queries, sessions, plan editing |
| `src/plans.ts` | Creating, activating and deleting whole plans |
| `src/training.ts` | What every exercise trains, the training rules with sources, the analysis of the log and the check of a plan |
| `src/mcp.ts` | Stateless MCP server (Streamable HTTP, JSON responses) and tool definitions |
| `src/access.ts` | Cloudflare Access JWT verification |
| `public/` | The app (`index.html`, `app.js`, `style.css`), small pictograms (`img/`) and the typeface Schibsted Grotesk with its licence (`fonts/`) |
| `public/store.js` | What the phone keeps: last server data plus the queue of unsent changes, and the sync |
| `public/rules.js` | Shape of a plan, week, set and rep rules, shared by the Worker and the app |
| `public/sw.js` | Service worker: the files of the app, offline. `npm run sw` updates its file list and version |
| `migrations/` | D1 schema and seed |
| `scripts/seed-data.mjs` | The plan as data; `npm run seed` regenerates `migrations/0002_seed.sql` |
| `public/poses.js` | The pictograms as poses. The app draws the large ones itself, in the colour of the unit |
| `scripts/build-icons.mjs` | `npm run icons` writes the small ones for the lists, `public/img/*.svg` |
| `public/advice.js` | Common mistake, easier variant and stop sign per exercise, edited by hand |
| `public/muscles.js` | Muscle group and trained muscles per exercise, edited by hand |
| `public/focus.js` | What to watch per exercise: technique points and where they are on the body |
| `public/scenes.js` | How each exercise moves, and what the figure shows per technique point |
| `public/physics.js` | How the figure moves: controlled movements, free flight, and the pendulum of the kettlebell |
| `public/rig.js` | Drawing kit: body with fixed limb lengths, equipment, arrows, markers, and the colours of the units (`FIELDS`) |
| `public/figure.js` | One frame of the moving figure as SVG, and how its scenes repeat |
| `public/player.js` | Plays the figure in the technique view |
| `scripts/build-videos.mjs` | The same scenes as captioned films (`public/video/*.mp4`, `npm run videos`). The app no longer uses them |

## Local development

```sh
npm install
cp .dev.vars.example .dev.vars   # DEV_OPEN=1 disables the Access check locally
npm run dev                      # applies migrations to a local D1, serves http://localhost:8787
npm run dev:demo                 # the same for the demo
npm test                         # vitest in the Workers runtime
```

`http://localhost:8787` runs without the service worker, so that changed files show at once; `http://127.0.0.1:8787` has it.

## Offline

- Every change (start, entry, undo, finish, reopen, abort, week) is shown at once, queued in `localStorage` and sent in order.
  Changes carry their own date and week, so a training sent days later is filed correctly, and sending one twice is harmless.
- On a conflict the server wins: entries of a session that was deleted or replaced through MCP meanwhile are dropped, and the app says so.
- Past sessions can be looked at offline if they were finished on this phone.
- Entries belong to a user. If somebody else logs in on the same phone, they wait for their owner; logging out deletes them, after a warning.
- An expired Access login does not lock the app: it keeps working and offers "Neu anmelden" (`/?login`, which the service worker leaves alone).
- After changing anything in `public/` run `npm run sw` (a test checks it; `dev` and `deploy` do it themselves). Phones load the
  new version in the background and switch to it the next time the app is opened or resumed.

## Deploy

The D1 databases `repertoire` and `repertoire-demo` already exist (ids in `wrangler.jsonc`).

1. `npx wrangler login`
2. `npm run deploy` – applies the migrations and deploys, first the app, then the demo
   (`deploy:app` and `deploy:demo` do one of them).
3. `npx wrangler secret put MCP_TOKEN` – a long random string, e.g. `openssl rand -hex 24`.
4. `npx wrangler secret put OWNER_EMAIL` – the e-mail address you log in with. Without it the app answers `503`.

**Automatic builds (Workers Builds):** set the deploy command of the Worker `repertoire` to `npm run deploy`.
`npx wrangler deploy` alone skips the migrations and the demo. Never use `wrangler deploy --env demo` there: the build
forces the name of the connected Worker, so it would replace the app with the demo. `deploy:demo` switches that off.

Until Access is configured the app answers `503` on purpose; only `/mcp/<token>` works.

### Cloudflare Access (Zero Trust → Access → Applications)

1. Add a **self-hosted** application for the Worker's hostname (e.g.
   `repertoire.<subdomain>.workers.dev` or a custom domain), with an **Allow** policy for your
   e-mail address and those of your friends.
2. Add a second self-hosted application for the same hostname with path `mcp` and a
   **Bypass** policy for *Everyone*. Claude's connector cannot log in through Access; this path
   is protected by the secret token instead.
3. Copy the first application's **Application Audience (AUD) tag** and your team domain into
   `ACCESS_AUD` and `ACCESS_TEAM_DOMAIN` (`<team>.cloudflareaccess.com`) in `wrangler.jsonc`,
   then `npm run deploy` again. The Worker verifies the Access token on every app and API request.
4. In the first application's cookie settings set **SameSite** to **Lax**. The Worker already refuses
   cross-origin writes; this is a second layer.

Leave `repertoire-demo` out of Access: it is meant to be public.

### Connect Claude

Add a custom connector with the URL `https://<host>/mcp/<MCP_TOKEN>` (no authentication). Treat
the URL like a password. Then, for example: "Ich bin in Woche 8" → `set_week`; photos of the
filled-in cards → `log_session` per unit and date.

## MCP tools

| | |
| --- | --- |
| Look | `get_training_context` (everything for planning), `get_status`, `get_plan`, `get_history`, `list_exercises` |
| Plan | `update_profile`, `check_plan`, `create_plan`, `activate_plan`, `delete_plan` |
| Adjust | `update_plan_item`, `add_plan_item`, `remove_plan_item`, `upsert_exercise` |
| Log | `set_week`, `log_session`, `delete_session` |

**A new plan**, e.g. "Schau dir mein Training an und mach mir einen neuen Plan": Claude reads the context (profile, sets per muscle really
trained, skipped exercises, development of the lifts, rules with sources), asks for what is missing in the profile, writes a draft and
checks it. A draft changes nothing in the app. `activate_plan` switches, after you agreed; the old plan is archived with its
history and can be activated again.

The findings of `check_plan` are rules of thumb, not errors. A set counts 1 for the trained muscles and 0.5 for helping ones; jumps, swings and
mobility count for none. Strength is estimated from weight × reps (Epley, up to 12 reps), and is more exact when the reserve is logged.

Weights are in kg; where the plan says "2 × …" the weight is per dumbbell.

## Notes

- How weeks pass depends on the plan (`pace`). `calendar` (the original plan): week 1 starts on the Monday stored in `state.start_date`.
  `sessions` (default for new plans): from the week in `state.anchor` on, the next week starts on the Monday after all required units of
  a week are done, so a missed training is not lost. **Woche ändern** and `set_week` set both.
- The "Tier-Zirkel" (unit `D`, migration 0008; unit `E` in a plan that already had a `D` of its own, migration 0009) is a second way to do unit C at home: two skills, an animal circuit, upper back and a scored game. It counts as C, like
  "C zuhause", and has its own warm-up (`own_warmup`, labels `0a` and `0b`), so the common card is not shown with it. The score of the game goes into the free text for the repetitions.
  It does not replace the pulling of unit C: `back-widow` is therefore not counted as a pull in `check_plan`.
- A plan's phases, units and special weeks are JSON in `plans.structure`; empty means the original plan (`ORIGINAL` in `public/rules.js`).
  Sessions keep the plan they were done with, and an exercise removed from a plan still shows in past sessions.
- The look is described in `DESIGN.md`: one flat colour per unit (A blue, B green, C yellow, everything else silver) with black figures.
- `public/icon-*.png` and `apple-touch-icon.png` are rendered from `public/icon.svg`; re-render them when it changes.
- To check a motion, open the exercise in the app, or run `npm run videos -- --sheet sheet.png <name>` for a contact sheet (needs
  a global Playwright with Chromium). The MP4 files are kept for now but not used by the app, so they need no new
  rendering after a change; `npm run videos -- <name>` does it (needs ffmpeg too).
- How the figure moves is in `physics.js`. Movements under control of the muscles run from pose to pose with as little jerk as possible (`smooth`). Squat jump, box jump,
  pogo hops and kettlebell swing obey gravity instead: in their tracks a third entry, `"even"`, hands the timing to the pose. The numbers in `swing` (`scenes.js`) fit
  together; after changing one, the others need a new search. Tests check the flight curves, that the bell comes back, and that no joint jumps in any exercise.
- After changing a pose in `poses.js`, `rig.js` or `scenes.js`, or a point in `focus.js`, run `npm run icons` and `npm run sw`.
- A new exercise for everybody needs a pose in `poses.js`, technique points in `focus.js`, a scene in `scenes.js`, entries in
  `advice.js`, `muscles.js` and `TRAITS` in `src/training.ts`, and a new migration that inserts it (see `0005_more_exercises.sql`); then `npm run icons` and
  `npm run sw`. It is then in the list, but in nobody's plan: that takes `add_plan_item` or `update_plan_item` through MCP.
- An exercise added through MCP has a technique view, a moving figure and a muscle group only if it uses one of the generated pictograms;
  otherwise it is listed under "Weitere Übungen", and counts in `check_plan` only with `traits` of its own.
- `exercises.video_url` is unused since migration 0004: there are no links to external videos any more.
- Changing the plan after deployment is done through MCP (data lives in D1). `seed-data.mjs`
  is only the initial state, without the exercises added later by migrations; editing an already applied migration has no effect.
