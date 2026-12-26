---
name: Trainingsplan
description: Black sports-sign figures on one flat colour per training unit, with large type and few controls.
colors:
  unit-a-blue: "#4bb1f5"
  unit-b-green: "#5fc873"
  unit-c-yellow: "#ffc21a"
  no-unit-silver: "#c9ced6"
  on-field-ink: "#0e0e10"
  equipment-white: "#ffffff"
  signal-red: "#c8102e"
  signal-red-text-night: "#ff8591"
  paper: "#ffffff"
  paper-night: "#0e0e10"
  ink: "#0e0e10"
  ink-night: "#f4f4f6"
  muted: "#5b5b62"
  muted-night: "#a9a9b2"
  soft: "#f0f0f3"
  soft-night: "#202024"
  press: "#e3e3e8"
  press-night: "#2e2e33"
  line: "#dcdce1"
  line-night: "#2e2e33"
  edge: "#83838b"
  edge-night: "#7d7d87"
typography:
  display:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "clamp(2.6rem, 17vw, 4.25rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "clamp(min(1.9rem, 11vw), 10.5vw, 2.6rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.035em"
  dose:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "clamp(3rem, 16vw, 4rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.045em"
  weight:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "2rem"
    fontWeight: 800
    letterSpacing: "-0.04em"
  title:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.4
  action:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 800
    lineHeight: 1.4
  label:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.4
rounded:
  control: "6px"
spacing:
  gap: "1.25rem"
  gap-narrow: "1rem"
  between-controls: "0.4rem"
  between-rows: "0.5rem"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.action}"
    rounded: "{rounded.control}"
    padding: "0.5rem 1rem"
    height: "max(3.25rem, 48px)"
  button-primary-night:
    backgroundColor: "{colors.ink-night}"
    textColor: "{colors.paper-night}"
  button:
    backgroundColor: "{colors.soft}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0.5rem 1rem"
    height: "max(3.25rem, 48px)"
  button-active:
    backgroundColor: "{colors.press}"
  button-technique:
    backgroundColor: "{colors.on-field-ink}"
    textColor: "{colors.equipment-white}"
    rounded: "{rounded.control}"
    padding: "0 0.8rem 0 0.6rem"
    height: "44px"
  icon-button:
    backgroundColor: "{colors.soft}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    size: "44px"
  segment:
    backgroundColor: "{colors.soft}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "48px"
  segment-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  set:
    backgroundColor: "{colors.soft}"
    textColor: "{colors.muted}"
    rounded: "{rounded.control}"
    height: "48px"
  set-done:
    backgroundColor: "{colors.unit-c-yellow}"
    textColor: "{colors.on-field-ink}"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 0.75rem"
    height: "max(3rem, 48px)"
  error:
    backgroundColor: "{colors.signal-red}"
    textColor: "{colors.equipment-white}"
    rounded: "{rounded.control}"
    padding: "0.6rem 0.9rem"
---

# Design System: Trainingsplan

## Overview

**Creative North Star: "The Olympic Sports Sign"**

Every page with content opens with one flat field of colour that says which unit this is. On it stands a black figure doing the exercise, drawn large, with white equipment. The figure is the interface: it says what to do before any word is read.

Below the field the page is plain paper, white by day and near-black at night. Hierarchy comes from type size, weight and a few hairlines, never from boxes. What is filled there is something to press; what matters most is black by day and near-white at night.

The look rejects pastel cards and the black-plus-neon fitness app.

**Key Characteristics:**
- One flat field colour per unit, the same by day and night, always with near-black ink on it.
- Large black figures with solid white equipment.
- One self-hosted typeface, very heavy for names and numbers.
- One corner radius for controls; no shadows, no outlines around content.
- Sets, weight and main button within reach of the thumb.

## Colors

Four flat field colours carry meaning; everything else is near-black, white and cool grey.

### Primary
- **Unit A Blue** (#4bb1f5), **Unit B Green** (#5fc873), **Unit C Yellow** (#ffc21a): the page field, the ground of the figure, a finished set, the suggested weight increase, the shown technique point, the rest clock and text selection. Yellow is also the ground of the app icon.
- **No-Unit Silver** (#c9ced6): the same roles for "C zuhause" and the "Tier-Zirkel", for "Übungen", and for the closing page of a unit that was ended with open exercises. It is also the default before data arrives.

The values live twice: `FIELDS` in `public/rig.js` is the source, and `--field` in `public/style.css` holds only the silver default. `render()` in `public/app.js` sets `--field` and the browser's `theme-color` from `unitOnScreen()`. A past unit opened from the list keeps its unit colour.

### Neutral
- **On-Field Ink** (#0e0e10, `--on`): text, figures and controls on any field. Contrast is 8.2:1 on blue, 9.2:1 on green, 11.9:1 on yellow and 12.2:1 on silver; white would reach at most 2.4:1.
- **Equipment White** (#ffffff): plates, dumbbells and kettlebells on a field; text on ink buttons there.
- **Paper, Ink, Muted, Soft, Press, Line, Edge** (`--bg`, `--ink`, `--muted`, `--soft`, `--press`, `--line`, `--edge`): page, text, secondary text, resting control, pressed control, hairline, input border. Each has a `-night` value, switched by `prefers-color-scheme`.

### Signal
- **Signal Red** (#c8102e): the error message, an invalid weight, and mistakes drawn on the figure. As text at night it becomes #ff8591 (`--wrong`), used for "Häufiger Fehler" and "Stopp-Zeichen".

### Named Rules
**The One Field Rule.** A page shows one field colour, and it means the unit. Never use a unit colour as decoration or for another unit.

**The Same Day and Night Rule.** Fields and what stands on them do not change in dark mode. Use `--on` on a field, never `--ink`, which turns near-white at night.

## Typography

**Display Font:** Schibsted Grotesk (fallback system-ui, sans-serif)
**Body Font:** the same

One variable file (`public/fonts/schibsted-grotesk.woff2`, weights 400 to 900, licence beside it) serves the whole interface. Contrast comes from size and weight: names and numbers are heavy and tightly set, text is regular.

### Hierarchy
- **Display** (800, clamp(2.6rem, 17vw, 4.25rem), 1): the unit name on "Heute", if it is short.
- **Headline** (800, clamp(min(1.9rem, 11vw), 10.5vw, 2.6rem), 1): every other page title. Long German words may hyphenate.
- **Dose** (800, clamp(3rem, 16vw, 4rem), 1): sets × repetitions, the largest text on paper. Long amounts drop to clamp(2rem, 11vw, 2.75rem); "/ Seite" stays at 1.125rem.
- **Weight** (800, 2rem): today's weight in the bar.
- **Title** (800, 1.25rem, 1.2): section headings. A name in a list is 700 at 1.0625rem.
- **Action** (800, 1.125rem): the main button. Other buttons are 700 at 1rem.
- **Body** (400, 1rem, 1.4): cues and explanations; the column is at most 34rem wide.
- **Label** (400, 0.875rem): secondary facts, usually in Muted.

### Named Rules
**The Size Is Importance Rule.** The amount beats everything else on paper. Do not make a second element compete with it; make it smaller or muted.

**The Rem Rule.** Type is in rem, so it follows the size set on the phone. Touch targets keep a minimum in px.

## Layout

One centred column (34rem at most, side padding `--gap` 1.25rem) holds every page. The field runs to both edges of the window, and its colour goes on sideways on wide screens.

**Training page, top to bottom:** status line, progress bars, name, "Worauf achten", figure at the bottom right of the field; then the amount with "Ziel", "RIR" and "Pause" beside it, cue, last time, suggested increase, optional inputs and navigation. The bar comes last: rest clock, sets, weight and "Erledigt".

**The bar** sticks to the bottom from 33rem of height, or 21rem in landscape. On lower screens it scrolls with the page, because it would cover the exercise. A bar with a single button (`.startbar`) always sticks. `--covered` holds its measured height, so keyboard focus is never hidden behind it.

**Breakpoints** are in rem, so large type triggers them too:
- **max-width 22.4rem** (320 px phones, or larger type): `--gap` 1rem, smaller figures, weights below names, hyphenated text.
- **max-width 16rem** (a phone at 200 % type): the amount scales with the screen, and button icons in the navigation give way to words.
- **max-height 42rem, portrait** (low phones): the button and figure stand side by side, and field and bar tighten, so that the amount shows above the bar.
- **min-width 44rem** (landscape and desktop): the training page splits in half, with the sticky figure field at the left and the form and its bar at the right.
- **min-width 40rem:** the technique view is a 30rem window if the screen is at least 34rem high; if lower, figure and points stand side by side. On a phone it is a full page.

Safe-area insets are part of the padding at the top, at the bottom, and beside the field in landscape.

### Named Rules
**The Thumb Rule.** Sets, weight and the main button stay together in the bar at the bottom. Nothing that is optional joins them.

**The 44 Pixel Rule.** Every button and input is at least 44 px in each direction; sets, segments and list rows are at least 48 px high, the main button max(3.25rem, 48px). A smaller mark, such as the info icon beside "RIR", gets an invisible larger target.

## Elevation & Depth

Flat, with no shadows. What sticks over the page is separated by a hairline and an opaque ground. The technique window on wide screens is separated by a dark backdrop (rgb(14 14 16 / .6)).

`box-shadow` appears only as a hard-edged ring without blur: 2px ink inside the next set, 2px red inside an invalid weight, and a ring of paper colour that covers content scrolling behind the sticky unit switch. None of them suggests height.

### Named Rules
**The Flat Rule.** No shadows, gradients or tinted boxes. If two things need separating, use space first and a 1px hairline second.

## Shapes

Controls are nearly square, with one gentle radius (6px, `--radius`). Fields, bars, progress marks and list rows have square corners. Content has no outline; lists are divided by 1px lines.

Three deliberate exceptions exist: round number badges on technique points, which repeat the badges on the figure; the technique window on wide screens (10px); and the app icon.

Inputs are the only controls with a border (1.5px, `--edge`). Icons are simple strokes (2.8 on a 24 grid, round ends) in the text colour.

## Components

### Buttons
- **Primary:** ink on paper colours, 800, full width or beside the weight. At most one per page, for the next step. Hover and press only reduce opacity (.88 and .8).
- **Normal:** Soft fill, 700. It darkens to Press. "Trotzdem … starten" uses this form because it is not the recommended step.
- **On a field:** "Worauf achten" and the close button are On-Field Ink with white, by day and night.
- **Link button:** underlined text for the rare or destructive ("Überspringen", "Training abbrechen …").
- **States:** focus is a 3px outline in ink, or in On-Field Ink on a field. Disabled is 40 % opacity, waiting 60 %.

### Segments and chips
Choose one of several: unit, phase, muscle group. Selected is ink. On a field, resting ones are 42 % white and the selected one is On-Field Ink with white.

### Sets (signature)
One button per set. Open: Soft with a muted number. Next: a 2px ink ring. Done: the unit colour with the repetitions reached, larger. The colour wipes up from below.
If the sets differ in weight, each one says its own in small text, and an underlined action below sets them all to the weight shown.

### Reserve
After a set, five equal chips above the sets ask how many repetitions would still have been possible: 0 to 3 and 4+. Selected is ink. Nothing is preselected, because a guess would falsify the log.

### Weight stepper
Minus, a number that can be typed, plus. The number has no fill or border until it is focused.

### Rest clock
A black strip (#2e2e33 at night) on top of the bar. A 5px line in the unit colour grows along its bottom. When the rest is over, the whole strip lights up in the unit colour with near-black text and says "Bereit".

### Progress bars
One 5px bar per exercise on the field: faint is open, solid is done, outlined is skipped, and the current one is 11px high.

### Lists
Figure, name with amount, and weight at the right; a 1px line between rows. The figures here have no ground and follow dark mode: near-white figure, dark equipment with a near-white edge. An exercise without a pictogram shows a dumbbell icon.

### Messages
Hints are plain text, with the key words in bold. "Rückgängig" is a line of text with an underlined action. Three status surfaces are filled although they are not buttons: an error (red), the offline line at the top (black) and the rest clock. They interrupt; nothing else may.

### Inputs
Label above in Muted, 1.5px Edge border, 700 text, at least 48px high.

### Technique view
The figure moves on the field and stays in view while the points below it scroll. The shown point takes the unit colour. Points on the figure are white with a dark edge; mistakes are red with a white edge, so both are visible on the body and on every field. Circles lie behind the figure (`ringPath`) and are wide enough to show around the part; they never cover it. Where a plate or the trunk would hide one, give the point a larger `r`. The title row, the figure (`--figure`) and the caption stay low, because they take room from the points.

### Figures (signature)
All are drawn by `public/rig.js` from one body with fixed limb lengths; pictogram and moving figure share it.
- **Body:** solid On-Field Ink. A thin edge in the ground colour (`halo`) separates limbs that cross.
- **Load:** plates, dumbbells and kettlebells are solid white with a dark edge. Benches, boxes, floors and stands are darker tints of the field, so that they stay in the background.
- **Plates:** behind the body in the squat and hip thrust (`disc`), so that the head stays visible. The hands hold the bar inside the plate, so it hides them; in the squat only the elbow shows, 45° down and back; in front in the deadlift and Romanian deadlift, where the plate hangs from the hands (drawn after `side()`).
- **Far limbs:** a tint, 42 % ink on the field. One that almost coincides with the near limb is left out (`COVERED`); a moving figure decides this once for the whole scene, so that no limb blinks. A far leg that carries the weight is solid ink (`work: true`).

Colours are passed in with `onField(unit)`; list figures use `PAPER` and `NIGHT`. After a change in the drawing kit, compare all figures, on all fields and on dark paper.

### Motion
Figures move at the speed of the real exercise. Controlled movements start and stop softly; in jumps, hops and the kettlebell swing gravity sets the pace (`public/physics.js`). No joint may jump from one place to another.

Colour changes take .15s; a finished set takes .3s and a finished rest .35s with cubic-bezier(.16, 1, .3, 1); the rest line moves linearly. All of it applies only without `prefers-reduced-motion`. With it, the technique figure shows a still picture until the user presses play.

### Named Rules
**The Pressable Rule.** On paper, only what can be pressed is filled. Text, hints and facts have no box; the three status surfaces above are the only exceptions.

**The One Body Rule.** A figure comes from the drawing kit or it is not shown. No photos, no other illustration style.

## Do's and Don'ts

### Do:
- **Do** take field colours from `FIELDS` in `public/rig.js`, and use `var(--field)` with `var(--on)` in CSS.
- **Do** keep near-black (#0e0e10) on every field, by day and night.
- **Do** leave out a far limb that coincides with the near one, and draw a far leg that carries the weight in solid ink.
- **Do** keep sets, weight and "Erledigt" in the bar at the bottom.
- **Do** use `var(--radius)` (6px) for every new control, and at least 44 px in each direction.
- **Do** check each change at 320 px, 200 % type, landscape, desktop and in dark mode.
- **Do** separate content with space and 1px lines.

### Don't:
- **Don't** put white text on a field; it reaches at most 2.4:1.
- **Don't** give silver to unit A, B or C while it is in progress or complete, or a unit colour to "C zuhause" or a page without a unit.
- **Don't** draw the plate in front of the body in the squat or hip thrust, or behind it in the deadlift or Romanian deadlift.
- **Don't** fill or outline a hint, a fact or a list row.
- **Don't** add shadows, gradients, pastel cards or neon on black.
- **Don't** add a second typeface, or load a font from another server.
- **Don't** make the bar stick on screens lower than 33rem in portrait or 21rem in landscape, unless it holds a single button.
