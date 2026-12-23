// Generates public/img/<name>.svg, the small pictogram of the lists, per exercise. Poses are in public/poses.js. Run `npm run icons`.
import { mkdirSync, writeFileSync } from "node:fs";
import focus from "../public/focus.js";
import poses from "../public/poses.js";
import { svg, warnings } from "../public/rig.js";

const out = new URL("../public/img/", import.meta.url);
mkdirSync(out, { recursive: true });
for (const [name, draw] of Object.entries(poses)) {
  if (!focus[name]) throw new Error(`no technique points for ${name}`);
  svg(name, draw, { focus: focus[name] }); // drawn by the app; here only to be checked
  writeFileSync(new URL(`${name}.svg`, out), svg(name, draw));
}
for (const w of new Set(warnings)) console.warn("warning:", w);
if (warnings.length) process.exitCode = 1;
console.log(`${Object.keys(poses).length} pictograms`);
