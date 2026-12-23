// Writes the list of files and their version into public/sw.js. A changed file gives a new version, which phones then download.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const dir = fileURLToPath(new URL("../public/", import.meta.url));
const hash = (files) => {
  const h = createHash("sha256");
  for (const f of files) h.update(f + "\0").update(readFileSync(dir + f));
  return h.digest("hex").slice(0, 12);
};

/** sw.js as it should be for the files in public/. */
export function build() {
  const all = readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && !e.name.startsWith("."))
    .map((e) => `${e.parentPath}/${e.name}`.replaceAll("\\", "/").replace(/\/+/g, "/").slice(dir.length)).sort();
  // The PNG icons are only needed for installing.
  const app = all.filter((f) => f !== "sw.js" && !f.startsWith("video/") && !f.endsWith(".png"));
  const lines = [
    `const VERSION = "${hash(app)}";`,
    `const VIDEOS = "${hash(all.filter((f) => f.startsWith("video/")))}";`,
    `const FILES = ${JSON.stringify(app.map((f) => (f === "index.html" ? "/" : "/" + f)))};`,
  ];
  return readFileSync(dir + "sw.js", "utf8").replace(/const VERSION = [\s\S]*?(?=\/\/ end of generated lines)/, lines.join("\n") + "\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(dir + "sw.js", build());
