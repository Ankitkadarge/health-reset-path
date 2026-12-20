// The planner and Saathi live in ../lib (used by the command-line tools).
// The website keeps a copy in lib/planner and lib/saathi, because Next.js only builds files inside web/.
// Run `npm run sync:planner` after changing them. It also runs before every build when ../lib exists.
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
const SKIP = new Set(["local.ts"]); // uses the local file store; the website uses Supabase
let copied = 0;
for (const dir of ["planner", "saathi"]) {
  const src = new URL(`../../lib/${dir}/`, import.meta.url), dst = new URL(`../lib/${dir}/`, import.meta.url);
  if (!existsSync(src)) { console.log(`sync: ../lib/${dir} not found, keeping the copy`); continue; }
  mkdirSync(dst, { recursive: true });
  for (const f of readdirSync(src).filter((f) => f.endsWith(".ts") && !SKIP.has(f))) {
    const body = readFileSync(new URL(f, src), "utf8").replace(/from "(\.{1,2}\/[^"]+)\.js"/g, 'from "$1"');
    writeFileSync(new URL(f, dst), `// COPY of ../lib/${dir}/${f}. Do not edit here: edit the original and run npm run sync:planner.\n` + body);
    copied++;
  }
}
console.log(`sync: copied ${copied} files`);
