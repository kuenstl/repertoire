# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Primary: the owner, mid-workout.** Phone in hand between sets, at the gym or at home, working through one
exercise after another. The job: do the next exercise correctly, and record it.

**Secondary: friends** whom the owner lets in. Each starts from a copy of the original plan and has their own week
and history. They use the same app but do not drive design decisions.

The public demo is a copy of the app with sample data. Its visitors are not a design priority.

## Product Purpose

A phone web app for doing and logging strength training. Planning and reviewing happens with Claude through MCP; the app is for
the training itself. The first plan, 12 weeks in 3 phases with units A / B / C, "C zuhause", warm-up and cool-down, was transcribed
from printed training cards; the "Tier-Zirkel", a second home variant of C, was added later. Further plans can have other phases, units and lengths.

**Success means training with good technique:** exercises are done correctly and safely. Logging serves that goal
and comes second.

## Positioning

From the repository, not discussed in the interview:

- Every exercise in the plan has its own technique guidance: numbered points on the body, a common mistake with its
  fix, an easier variant, a sign to stop where one applies, and a moving figure that repeats the movement or a single point.
- The owner's plans are made, checked and adapted by talking to Claude, through an MCP endpoint, not in an editor inside the app.

## Operating Context

- **Rhythm:** set by the plan. The first one has three units a week (Tuesday A, Thursday B, Sunday C) and lighter weeks 8 and 12. In a new
  plan a week goes on until its required units are done, and units can be optional or without a fixed day.
- **In a session:** one exercise at a time. Read the cue, check the technique if needed, do the sets, adjust the
  weight, optionally tap each set and how many reps were left, tap "Erledigt" or "Überspringen".
- **Outside a session:** the plan and all exercises can be looked up.
- **With Claude:** the owner makes and changes plans, sets the week and adds past sessions through MCP, so data can change
  while the app is open.
- **Access:** login through Cloudflare Access; the app can be installed to the home screen.

## Capabilities and Constraints

- Views: Heute (with the running training) is the app. Plan and Übungen are pages to look something up, opened from Heute or from a
  training's Übersicht; they are not permanent navigation. The technique view opens from any pictogram.
- The app works without a connection once it has been opened online: plan, technique and the whole training. Entries
  wait on the phone and are sent later; a line at the top says so.
- The figures move in the app itself, drawn on the phone, so they are there offline. Nothing moves by itself if the phone asks for
  reduced motion.
- An exercise added through MCP has technique points, a moving figure and a muscle group only if it uses one of the generated
  pictograms. Screens must work without them.
- Currently plain HTML, CSS and JavaScript without a framework or front-end build, on Cloudflare's free tier. This
  describes today's app; it was not confirmed as a fixed commitment.

**Terminology** (keep as is): Woche, Phase, Einheit A / B / C / C zuhause, Tier-Zirkel, Übung, Sätze × Wiederholungen,
Reserve (RIR), Pause, Ziel, Aktuell, Entlastung, Worauf achten, Häufiger Fehler, Leichter, Stopp-Zeichen, Ganze Bewegung.
Weights are in kg with a decimal comma; "2 ×" means per dumbbell.

**After the last week** the app says so and stays usable; the next plan comes from Claude.

## Brand Commitments

- **German only.** All interface text is German, in the current short, informal style ("du").
- **Generated figures.** Pictograms and moving figures come from the project's own drawing scripts
  (`public/rig.js` and what uses it). No stock photos, no external videos.

The name "Trainingsplan" stays. The look (black figures on one flat colour per unit, and an icon to match) was chosen by the owner in
December 2026.

## Evidence on Hand

- 75 exercises, 14 of them in no plan and 12 only in the "Tier-Zirkel", each with a pictogram (`public/poses.js`), a movement (`public/scenes.js`), technique points
  (`public/focus.js`), advice (`public/advice.js`) and trained muscles (`public/muscles.js`).
- The technique points follow a literature check from December 2026. Most are coaching consensus; the few backed by
  studies, and the disputed ones, are listed at the top of `public/focus.js`. Do not present consensus as proven.
- The plan itself: `scripts/seed-data.mjs`, transcribed from the printed cards. The "Tier-Zirkel" is in `migrations/0007_animal_circuit.sql`, from a research report of
  December 2026; that it is more fun is plausible, not proven.
- The demo's training history is invented (`src/demo.ts`). There are no testimonials, user numbers or results; do not
  make any up.

## Product Principles

1. **Technique before logging.** When the two compete for space or attention, correct and safe execution wins.
2. **Design for the moment between sets.** Phone in hand, a short glance, one exercise at a time.
3. **Guidance is one tap away, during the exercise.** It never costs the user their place or what they typed.
4. **Say how sure we are.** Technique advice stays honest about consensus, evidence and dispute.
5. **One figure, one language.** Pictogram, technique points and moving figure show the same drawn body and the same words.
