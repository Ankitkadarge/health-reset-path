// Test Saathi's replies: send each message in a tests file to Saathi with the real AI, as the synthetic Rajendra (TEST),
// show each reply next to its "Good reply" note, check what code can check, and save the run to compare with the next.
// How to write tests: evals/saathi/examples.md. Needs OPENAI_API_KEY in .env.local, except with --check.
// Run: npm run try:replies                      every test (in my-tests.md if it exists, else examples.md)
//      npm run try:replies -- 3 7               only tests 3 and 7
//      npm run try:replies -- --check           only check the tests file: no AI, no cost
//      npm run try:replies -- --effort medium   let the AI think more (Saathi uses low)
//      npm run try:replies -- --model <name>    try another AI model
//      npm run try:replies -- --cases <file>    use another tests file
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import OpenAI from "openai";
import type { Incoming } from "../lib/saathi/saathi.js";
import {
  LANG_NAME, NeedsAI, SAMPLE_FILE, aiLine, checksLine, didLine, errorResult, lastRun, noAI, parseTests,
  reportMarkdown, runLabel, runTest, stamp, summaryLines, toldLanguage,
  type AiClient, type ReplyTest, type Result, type Run, type Sample,
} from "./reply-tests.js";

const FOLDER = "evals/saathi";
const RUNS = join(FOLDER, "runs");
const EFFORTS = ["none", "minimal", "low", "medium", "high", "xhigh", "max"];
const USAGE = `How to use it:
  npm run try:replies                      run every test
  npm run try:replies -- 3 7               run only tests 3 and 7
  npm run try:replies -- --check           only check the tests file (no AI, no cost)
  npm run try:replies -- --effort medium   let the AI think more (Saathi uses low)
  npm run try:replies -- --model <name>    try another AI model
  npm run try:replies -- --cases <file>    use another tests file
How to write tests: ${FOLDER}/examples.md`;

function stop(message: string): never {
  console.error(message);
  process.exit(1);
}

function readArgs() {
  const options = { cases: { type: "string" }, effort: { type: "string" }, model: { type: "string" }, check: { type: "boolean" }, help: { type: "boolean", short: "h" } } as const;
  try {
    return parseArgs({ args: process.argv.slice(2), allowPositionals: true, options });
  } catch (e) {
    const err = e as Error & { code?: string };
    const unknown = err.code === "ERR_PARSE_ARGS_UNKNOWN_OPTION" && err.message.match(/'([^']+)'/)?.[1];
    return stop(`${unknown ? `${unknown} is not an option.` : err.message}\n\n${USAGE}`);
  }
}
const args = readArgs();
if (args.values.help) { console.log(USAGE); process.exit(0); }
const effort = args.values.effort?.toLowerCase();
if (effort && !EFFORTS.includes(effort)) stop(`--effort is one of ${EFFORTS.join(", ")}. Saathi uses low.`);

// The tests file: the one asked for, else the founder's own, else the examples.
const casesPath = args.values.cases ?? [join(FOLDER, "my-tests.md"), join(FOLDER, "examples.md")].find((f) => existsSync(f)) ?? join(FOLDER, "examples.md");
if (!existsSync(casesPath)) stop(`There is no tests file at ${casesPath}.`);
const cases = relative(process.cwd(), resolve(casesPath)).split("\\").join("/");
const { tests: all, problems } = parseTests(readFileSync(casesPath, "utf8"));

// Photos, relative to the tests file. Checked before any AI call, so a typo costs nothing.
const images = new Map<number, Incoming["image"]>();
const MIME: Record<string, string> = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };
for (const t of all.filter((t) => t.photo)) {
  const file = resolve(dirname(casesPath), t.photo!);
  const mime = MIME[extname(file).toLowerCase()];
  if (!existsSync(file)) problems.push(`Test ${t.n} "${t.name}": there is no photo at ${file}.`);
  else if (!mime) problems.push(`Test ${t.n} "${t.name}": the photo must be a JPG, PNG or WebP file. iPhone HEIC photos: send yourself a copy as JPG first.`);
  else images.set(t.n, { mime, base64: readFileSync(file).toString("base64") });
}
if (problems.length) stop(`${cases} needs fixing before it can run:\n${problems.map((p) => `- ${p}`).join("\n")}\n\nHow to write tests: ${FOLDER}/examples.md`);

const picked = args.positionals.map((p) => Number(p));
for (const [i, n] of picked.entries())
  if (!Number.isInteger(n) || n < 1 || n > all.length) stop(`"${args.positionals[i]}" is not a test number. ${cases} has tests 1 to ${all.length}.`);
const tests = picked.length ? all.filter((t) => picked.includes(t.n)) : all;
const sample = JSON.parse(readFileSync(SAMPLE_FILE, "utf8")) as Sample;
const pad = (label: string) => `  ${label.padEnd(11)} `;
const indented = (s: string) => s.replace(/\n/g, `\n${" ".repeat(14)}`);

// --check: the file is fine; show each test and run what needs no AI.
if (args.values.check) {
  console.log(`${cases}: ${all.length} tests, no problems.\n`);
  let calls = 0;
  for (const t of tests) {
    const told = toldLanguage(t);
    console.log(`${t.n}. ${t.name} (${t.time}${t.language !== "hi" ? `, signed up in ${t.language}` : ""})`);
    try {
      const r = await runTest(t, { sample, client: noAI, image: images.get(t.n) });
      console.log(`${pad("Answered")}by the code, without the AI: ${r.route} reply\n${pad("Checks")}${checksLine(r)}`);
    } catch (e) {
      if (!(e instanceof NeedsAI)) throw e;
      calls++;
      const lang = t.expect.filter((x) => x.check === "language")
        .map((x) => `${x.values.includes(told) ? "✓" : "✗"} language ${x.values.join(" or ")}${x.values.includes(told) ? "" : ` (got ${told})`}`);
      const rest = t.expect.filter((x) => x.check !== "language").map((x) => `${x.check} ${x.values.join(" or ")}`);
      console.log(`${pad("Language")}Saathi will be told to reply in ${LANG_NAME[told]}${lang.length ? `: ${lang.join(", ")}` : ""}`);
      console.log(`${pad("Checks")}${[...rest, "no promise words", "reply in the right script"].join(", ")}, after the AI replies`);
    }
  }
  console.log(`\nA full run makes ${calls} AI call${calls === 1 ? "" : "s"}. Run it with: npm run try:replies${picked.length ? ` -- ${picked.join(" ")}` : ""}`);
  process.exit(0);
}

if (!process.env.OPENAI_API_KEY)
  stop(`Saathi needs the OpenAI key to run these tests.
Add a line OPENAI_API_KEY=... to a file named .env.local in the project folder (it never goes to GitHub), then run this again.
To only check the tests file, without the AI: npm run try:replies -- --check`);

/** What to say when the AI service itself refuses: the same would happen to every test, so the run stops. */
function serviceProblem(e: unknown): string | null {
  if (!(e instanceof OpenAI.APIError)) return null;
  if (e instanceof OpenAI.APIConnectionError) return "Could not reach the AI service. Check the internet connection and try again.";
  switch (e.status) {
    case 401: return "The AI service did not accept the key. Check OPENAI_API_KEY in .env.local.";
    case 403: return "The key is not allowed to use this model. Check the OpenAI project's settings.";
    case 404: return `The AI service does not know this model. Check --model or OPENAI_MODEL. (${e.message})`;
    case 400: return `The AI service refused the request: ${e.message}${effort ? "\nThis model may not support that --effort." : ""}`;
    case 429: return "The AI service says too many requests, or the account has no credit left. Wait a minute, or check billing.";
    default: return `The AI service had a problem (${e.status ?? "no status"}): ${e.message}. Try again in a few minutes.`;
  }
}

function codeVersion(): string {
  try {
    const git = (...a: string[]) => execFileSync("git", a, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    return `${git("rev-parse", "--short", "HEAD")}${git("status", "--porcelain", "--", "lib") ? " + changes not committed" : ""}`;
  } catch {
    return "unknown";
  }
}

const previous = lastRun(RUNS, cases);
const before = new Map((previous?.results ?? []).map((r) => [r.name, r]));
const started = new Date();
const run: Run = { cases, started: started.toISOString(), code: codeVersion(), model: args.values.model ?? "", effort: effort ?? "", results: [] };
const client = new OpenAI() as unknown as AiClient;
console.log(`Testing Saathi's replies: ${tests.length} test${tests.length === 1 ? "" : "s"} from ${cases}, as Rajendra (TEST) on day 9.${effort ? ` Effort ${effort}.` : ""}${run.model ? ` Model ${run.model}.` : ""}\n`);

let stopped: string | null = null;
for (const t of tests) {
  let r: Result;
  try {
    r = await runTest(t, { sample, client, image: images.get(t.n), model: args.values.model, effort });
  } catch (e) {
    stopped = serviceProblem(e);
    if (stopped) break;
    r = errorResult(t, (e as Error).message ?? String(e));
  }
  run.results.push(r);
  if (r.ai) { run.model ||= r.ai.model; run.effort ||= r.ai.effort; }
  print(t, r, before.get(r.name));
}
run.model ||= "no AI call"; run.effort ||= "n/a";

function print(t: ReplyTest, r: Result, last?: Result) {
  console.log(`${t.n}/${all.length}  ${t.name}  (${t.time})`);
  for (const m of t.earlier) console.log(`${pad("Earlier")}${m.from === "saathi" ? "Saathi" : "Client"}: ${indented(m.text)}`);
  console.log(`${pad("Client")}${[t.message && indented(t.message), t.photo && `[photo ${t.photo}]`].filter(Boolean).join("  ")}`);
  if (r.error) console.log(`${pad("Error")}${r.error}`);
  else {
    console.log(`${pad("Saathi")}${indented(r.reply)}`);
    console.log(`${pad("Good reply")}${t.good}`);
    console.log(`${pad("Checks")}${checksLine(r)}`);
    console.log(`${pad("Saathi did")}${didLine(r)}`);
    console.log(`${pad("AI")}${aiLine(r.ai)}`);
  }
  if (last) console.log(`${pad("Last run")}${last.error ? `(could not run: ${last.error})` : indented(last.reply)}`);
  console.log("");
}

if (stopped) console.log(`Stopped: ${stopped}\n`);
if (!run.results.some((r) => !r.error)) process.exit(1);
mkdirSync(RUNS, { recursive: true });
const file = join(RUNS, `${stamp(started)}_${basename(cases, ".md")}`);
writeFileSync(`${file}.json`, `${JSON.stringify(run, null, 2)}\n`);
writeFileSync(`${file}.md`, reportMarkdown(run, previous));
console.log(summaryLines(run, previous).join("\n"));
console.log(`\nThis run: ${runLabel(run)}.\nSaved to read later: ${file}.md\nNow read each reply against its good-reply note: the checks are only half of it.`);
