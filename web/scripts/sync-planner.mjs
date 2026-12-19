// The planner lives in ../lib/planner (used by the command-line tools).
// The website keeps a copy in lib/planner, because Next.js only builds files inside web/.
// Run `npm run sync:planner` after changing the planner. It also runs before every build when ../lib exists.
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
const src = new URL("../../lib/planner/", import.meta.url), dst = new URL("../lib/planner/", import.meta.url);
if (!existsSync(src)) { console.log("sync-planner: ../lib/planner not found, keeping the copy"); process.exit(0); }
for (const f of readdirSync(src).filter((f) => f.endsWith(".ts"))) {
  const body = readFileSync(new URL(f, src), "utf8").replace(/from "(\.\/[^"]+)\.js"/g, 'from "$1"');
  writeFileSync(new URL(f, dst), "// COPY of ../lib/planner/" + f + ". Do not edit here: edit the original and run npm run sync:planner.\n" + body);
}
console.log("sync-planner: copied");
