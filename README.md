# repertoire – Trainingsplan

Phone-friendly web app for the 12-week winter strength plan (3 phases × units A / B / C, plus
"C zuhause" and the warm-up / cool-down card), with an MCP endpoint so Claude can adapt the plan
and backfill training history. Runs on Cloudflare's free tier: one Worker, one D1 database,
static assets. No framework, no frontend build.

## What it does

- **Heute** – current week and phase, suggested unit (Di → A, Do → B, So → C), deload hints
  (weeks 4, 8, 12), **Heute starten**.
- **Training** – one exercise at a time: pictogram, cue, sets × reps, RIR, rest, target and
  current weight (= last logged weight for that exercise), weight field with ± steps, optional
  reps / RIR, **Erledigt**, **Überspringen**, video link. Weeks 8 and 12 show the reduced sets.
- **Worauf achten** – technique view per exercise (button in the training, or tap any pictogram):
  the critical body parts marked and numbered, stance / grip width seen from above, short captions,
  then a common mistake with its fix, an easier variant and when to stop.
  The exercises of units 1A and 1B also have a short silent video there (**Kurzvideo ansehen**): the movement, each point
  in turn, and a typical mistake followed by the correct form. It is loaded only when tapped.
- **Plan** – all phases and units with targets, last weights and video links.
- **MCP** at `/mcp/<MCP_TOKEN>` – read status / plan / history, change plan items and exercises,
  set the current week, log past sessions.

## Layout

| Path | |
| --- | --- |
| `src/index.ts` | Router, auth gate |
| `src/core.ts` | Week logic, plan queries, sessions, plan editing |
| `src/mcp.ts` | Stateless MCP server (Streamable HTTP, JSON responses) and tool definitions |
| `src/access.ts` | Cloudflare Access JWT verification |
| `public/` | The app (`index.html`, `app.js`, `style.css`) and pictograms (`img/`) |
| `migrations/` | D1 schema and seed |
| `scripts/seed-data.mjs` | The plan as data; `npm run seed` regenerates `migrations/0002_seed.sql` |
| `scripts/build-icons.mjs` | The pictograms as poses; `npm run icons` regenerates `public/img/*.svg` and `public/focus.js` |
| `public/advice.js` | Common mistake, easier variant and stop sign per exercise, edited by hand |
| `scripts/icon-focus.mjs` | What to watch per exercise: markers and captions of the technique view |
| `scripts/build-videos.mjs` | The technique videos; `npm run videos` regenerates `public/video/*.mp4` and `public/videos.js` |
| `scripts/video-scenes.mjs` | How each exercise moves in its video, and what is shown per technique point |
| `scripts/icon-rig.mjs` | Drawing kit: body with fixed limb lengths, equipment, arrows, markers |

## Local development

```sh
npm install
cp .dev.vars.example .dev.vars   # DEV_OPEN=1 disables the Access check locally
npm run dev                      # applies migrations to a local D1, serves http://localhost:8787
npm test                         # vitest in the Workers runtime
```

## Deploy

The D1 database `repertoire` already exists (id in `wrangler.jsonc`); it is still empty.

1. `npx wrangler login`
2. `npm run deploy` – applies the migrations to the remote database and deploys the Worker.
3. `npx wrangler secret put MCP_TOKEN` – a long random string, e.g. `openssl rand -hex 24`.

Until Access is configured the app answers `503` on purpose; only `/mcp/<token>` works.

### Cloudflare Access (Zero Trust → Access → Applications)

1. Add a **self-hosted** application for the Worker's hostname (e.g.
   `repertoire.<subdomain>.workers.dev` or a custom domain), with an **Allow** policy for your
   e-mail address.
2. Add a second self-hosted application for the same hostname with path `mcp` and a
   **Bypass** policy for *Everyone*. Claude's connector cannot log in through Access; this path
   is protected by the secret token instead.
3. Copy the first application's **Application Audience (AUD) tag** and your team domain into
   `ACCESS_AUD` and `ACCESS_TEAM_DOMAIN` (`<team>.cloudflareaccess.com`) in `wrangler.jsonc`,
   then `npm run deploy` again. The Worker verifies the Access token on every app and API request.
4. In the first application's cookie settings set **SameSite** to **Lax**. The Worker already refuses
   cross-origin writes; this is a second layer.

### Connect Claude

Add a custom connector with the URL `https://<host>/mcp/<MCP_TOKEN>` (no authentication). Treat
the URL like a password. Then, for example: "Ich bin in Woche 8" → `set_week`; photos of the
filled-in cards → `log_session` per unit and date.

## MCP tools

`get_status`, `get_plan`, `list_exercises`, `get_history`, `set_week`, `log_session`,
`delete_session`, `update_plan_item`, `add_plan_item`, `remove_plan_item`, `upsert_exercise`.

Weights are in kg; where the plan says "2 × …" the weight is per dumbbell.

## Notes

- The plan week follows the calendar: week 1 starts on the Monday stored in `state.start_date`
  (set by the ± buttons in the app or `set_week`).
- `public/icon-*.png` and `apple-touch-icon.png` are rendered from `public/icon.svg`; re-render them when it changes.
- `npm run videos` needs ffmpeg, the font Inter and a global Playwright with Chromium. To add a video, add the exercise to
  `video-scenes.mjs`, check the motion with `npm run videos -- --sheet sheet.png <name>`, then run `npm run videos -- <name>`.
  After changing a pose or caption in `icon-rig.mjs` or `icon-focus.mjs`, render the videos again.
- An exercise added through MCP has a technique view only if it uses one of the generated pictograms.
- Changing the plan after deployment is done through MCP (data lives in D1). `seed-data.mjs`
  is only the initial state; editing an already applied migration has no effect.
