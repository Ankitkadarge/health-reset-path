// Saathi's reply tests: read a file of client messages, each with a note on what a good reply does, send each one to
// Saathi as the synthetic Rajendra (TEST), check what code can check, and keep each run to compare with the next.
// How to write the tests file: evals/saathi/examples.md. The command is scripts/try-replies.ts (npm run try:replies).
// tests/reply-tests.test.ts checks this file with a stand-in AI.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type OpenAI from "openai";
import { respond, type Context, type Incoming, type Outcome } from "../lib/saathi/saathi.js";
import { ROUTE_NAMES, cardById, routeFor } from "../lib/saathi/answers.js";
import { detectLanguage, type Lang } from "../lib/saathi/language.js";
import { ITEM_KEY } from "../lib/saathi/checklist.js";
import { BARRIERS } from "../lib/planner/adherence.js";

// ---- The tests file ----

export type Earlier = { from: "client" | "saathi"; text: string };
export const CHECKS = ["route", "alert", "on plan", "reason", "plan review", "ticks", "language"] as const;
export type CheckName = (typeof CHECKS)[number];
export type Expect = { check: CheckName; values: string[] }; // passes if any of the values is right
export type ReplyTest = {
  n: number;                  // place in the file, from 1
  name: string;
  line: number;               // line of its "## " heading
  message: string;
  good: string;               // what a good reply does, in the founder's words
  earlier: Earlier[];         // messages before this one, oldest first
  language: "hi" | "en" | "kn"; // the language the client signed up in
  time: string;               // HH:MM, India time
  photo: string | null;       // as written in the file, relative to it
  expect: Expect[];
};

export const DEFAULT_TIME = "16:00";
const ALLOWED: Record<Exclude<CheckName, "ticks">, readonly string[]> = {
  route: ROUTE_NAMES,
  alert: ["none", "review", "urgent"],
  "on plan": ["yes", "partly", "no", "n/a"],
  reason: [...BARRIERS, "none"],
  "plan review": ["yes", "no"],
  language: ["hi", "kn", "hinglish", "en"],
};
const LANG_WORDS: Record<string, Lang> = { hindi: "hi", kannada: "kn", english: "en" };
const FIELD = /^\s*(?:[-*+]\s+)?(?:\*\*)?(message|good reply|earlier|language|time|photo|expect)(?:\*\*)?\s*:\s*(?:\*\*)?\s*(.*)$/i;
const SKIP = /^\s*(#(?!# )|-{3,}\s*$|\*{3,}\s*$|_{3,}\s*$)/; // a title, a sub-heading or a line across the page

const unquote = (s: string) => {
  const t = s.trim();
  return /^".*"$|^“.*”$/s.test(t) && t.length >= 2 ? t.slice(1, -1).trim() : t;
};

/** "13:40", "1:40 pm" or "9 am" as HH:MM, or null. */
export function parseTime(s: string): string | null {
  const m = s.trim().toLowerCase().match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?$/);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2] ?? 0);
  if (m[3]) {
    if (h < 1 || h > 12) return null;
    h = (h % 12) + (m[3] === "pm" ? 12 : 0);
  }
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

function parseExpect(text: string, problem: (msg: string) => void): Expect[] {
  const out: Expect[] = [];
  for (const raw of text.split(/[,;\n]/)) {
    const piece = raw.trim().toLowerCase().replace(/\s+/g, " ");
    if (!piece) continue;
    const check = [...CHECKS].sort((a, b) => b.length - a.length).find((c) => piece === c || piece.startsWith(`${c} `) || piece.startsWith(`${c}:`));
    if (!check) {
      problem(`"${raw.trim()}" is not a check. A check starts with ${CHECKS.join(", ")}.`);
      continue;
    }
    const rest = piece.slice(check.length).replace(/^:/, "").trim();
    if (!rest) {
      problem(`"${raw.trim()}" needs a value, like "${check} ${check === "ticks" ? "walk" : (ALLOWED[check as Exclude<CheckName, "ticks">] ?? [""])[0]}".`);
      continue;
    }
    const values: string[] = [];
    for (let v of rest.split(/\s+or\s+/)) {
      if (check === "ticks") {
        const keys = v.split(/\s+and\s+|\s+/).filter(Boolean);
        if (!(keys.length === 1 && keys[0] === "none")) {
          const bad = keys.filter((k) => !ITEM_KEY.test(k));
          if (bad.length) {
            problem(`"${bad.join(", ")}" is not a step of today's list. Use sleep, meds, meal:breakfast, meal:lunch, walk, meal:dinner, habit:0, habit:1 or habit:2, or "none".`);
            continue;
          }
        }
        values.push(keys.join(" and "));
        continue;
      }
      if (check === "reason") v = v.replace(/\s+/g, "_");
      if (check === "language") v = LANG_WORDS[v] ?? v;
      const allowed = ALLOWED[check];
      if (!allowed.includes(v)) {
        problem(`"${check} ${v}": ${check} is one of ${allowed.join(", ")}.`);
        continue;
      }
      values.push(v);
    }
    if (values.length) out.push({ check, values });
  }
  return out;
}

/** Read a tests file. Everything before the first "## " heading is free text. */
export function parseTests(md: string): { tests: ReplyTest[]; problems: string[] } {
  const lines = md.replace(/^\uFEFF/, "").split(/\r?\n/);
  const tests: ReplyTest[] = [];
  const problems: string[] = [];
  type Field = { key: string; text: string[]; line: number };
  const blocks: { name: string; line: number; fields: Field[] }[] = [];
  lines.forEach((text, i) => {
    const heading = text.match(/^##(?!#)\s*(.*\S)\s*$/);
    if (heading) return void blocks.push({ name: heading[1].trim(), line: i + 1, fields: [] });
    const block = blocks.at(-1);
    if (!block || SKIP.test(text)) return;
    const f = text.match(FIELD);
    if (f) return void block.fields.push({ key: f[1].toLowerCase(), text: [f[2]], line: i + 1 });
    // Any other line carries on the field above it (a message over several lines); before the first field it is a note.
    block.fields.at(-1)?.text.push(text);
  });
  if (!blocks.length) problems.push(`No tests found. Each test starts with a line like "## Lunch with an extra roti".`);

  const names = new Set<string>();
  blocks.forEach((b, i) => {
    const problem = (msg: string, line = b.line) => problems.push(`Test ${i + 1} "${b.name}" (line ${line}): ${msg}`);
    if (names.has(b.name.toLowerCase())) problem("another test has the same name. Give each test its own name, so runs can be compared.");
    names.add(b.name.toLowerCase());
    const all = (key: string) => b.fields.filter((f) => f.key === key);
    const one = (key: string, label: string) => {
      const found = all(key);
      if (found.length > 1) problem(`${label}: is there twice.`, found[1].line);
      return found[0];
    };
    const multi = (f: Field | undefined) => (f ? f.text.join("\n").trim() : "");
    const flat = (f: Field | undefined) => (f ? f.text.join(" ").replace(/\s+/g, " ").trim() : "");

    const message = unquote(multi(one("message", "Message")));
    const good = flat(one("good reply", "Good reply"));
    const photoField = one("photo", "Photo");
    const photo = flat(photoField) || null;
    if (!message && !photo) problem(`it has no "Message:" line.`);
    if (!good) problem(`it has no "Good reply:" line. Say in a few words what a good reply does.`);

    const earlier: Earlier[] = [];
    for (const f of all("earlier")) {
      const m = multi(f).match(/^(saathi|client)\s*:\s*([\s\S]*)$/i);
      if (!m || !m[2].trim()) problem(`an "Earlier:" line starts with "Saathi:" or "Client:", then the message.`, f.line);
      else earlier.push({ from: m[1].toLowerCase() === "saathi" ? "saathi" : "client", text: unquote(m[2]) });
    }

    let language: ReplyTest["language"] = "hi";
    const langField = one("language", "Language");
    if (langField) {
      const v = flat(langField).toLowerCase();
      const code = v === "hinglish" ? "hi" : LANG_WORDS[v] ?? v;
      if (code === "hi" || code === "en" || code === "kn") language = code;
      else problem(`Language is the language the client signed up in: hi, en or kn.`, langField.line);
    }

    let time = DEFAULT_TIME;
    const timeField = one("time", "Time");
    if (timeField) {
      const t = parseTime(flat(timeField));
      if (t) time = t;
      else problem(`Time is India time, like 13:40 or 1:40 pm.`, timeField.line);
    }

    const expect = all("expect").flatMap((f) => parseExpect(f.text.join("\n"), (msg) => problem(msg, f.line)));
    tests.push({ n: i + 1, name: b.name, line: b.line, message, good, earlier, language, time, photo, expect });
  });
  return { tests, problems };
}

// ---- Running one test ----

export const TEST_DAY = "2026-12-21"; // a Monday. Every run uses the same day, so runs can be compared.
const APPROVED_AT = "2026-12-13T10:00:00+05:30"; // 8 days before: day 9 of the programme, day 2 of the 7-day meal plan
export const SAMPLE_FILE = "samples/rajendra.test-2026-12-19T13-15-00.json"; // the synthetic Rajendra (TEST) and his plan
export type Sample = { profile: Record<string, unknown> & { name: string }; plan: unknown };

export function contextFor(test: ReplyTest, sample: Sample): Context {
  return {
    name: sample.profile.name, language: test.language, plan: sample.plan, consent: "given", urgent_open: false,
    history: test.earlier, profile: sample.profile,
    programme: { months: 6, day: 9, plan_version: 1, plan_approved_at: APPROVED_AT },
  };
}
export const timeOf = (test: Pick<ReplyTest, "time">) => new Date(`${TEST_DAY}T${test.time}:00+05:30`);

/** What the AI service is asked and answers, as far as these tests need it. */
type Usage = { input_tokens?: number; input_tokens_details?: { cached_tokens?: number } | null; output_tokens?: number; output_tokens_details?: { reasoning_tokens?: number } | null };
export type AiRequest = { model?: unknown; reasoning?: { effort?: unknown } | null; [key: string]: unknown };
export type AiClient = { responses: { parse: (body: AiRequest) => Promise<{ usage?: Usage | null }> } };
export type AiUse = { model: string; effort: string; input: number; cached: number; output: number; thinking: number; ms: number };

/** Sends Saathi's request with another model or effort when asked, and notes what each call used. */
export function measured(client: AiClient, o: { model?: string; effort?: string } = {}) {
  let last: AiUse | null = null;
  const parse = async (body: AiRequest) => {
    const req: AiRequest = { ...body, ...(o.model ? { model: o.model } : {}), ...(o.effort ? { reasoning: { ...body.reasoning, effort: o.effort } } : {}) };
    const start = performance.now();
    const res = await client.responses.parse(req);
    const u = res.usage ?? {};
    last = {
      model: String(req.model ?? "?"), effort: String(req.reasoning?.effort ?? "default"),
      input: u.input_tokens ?? 0, cached: u.input_tokens_details?.cached_tokens ?? 0,
      output: u.output_tokens ?? 0, thinking: u.output_tokens_details?.reasoning_tokens ?? 0,
      ms: Math.round(performance.now() - start),
    };
    return res;
  };
  return { client: { responses: { parse } } as AiClient, take: () => { const u = last; last = null; return u; } };
}

/** For --check: a stand-in AI that stops the test, because the message needs the real one. */
export class NeedsAI extends Error {}
export const noAI: AiClient = { responses: { parse: async () => { throw new NeedsAI("needs the AI"); } } };

export type Tick = { item: string; status: string };
export type CheckResult = { label: string; pass: boolean; got: string };
export type Result = {
  n: number; name: string; time: string; message: string; photo: string | null; good: string; earlier: Earlier[];
  told: Lang;                 // the language Saathi was told to reply in, from the message
  reply: string;
  kind: Outcome["kind"] | "error";
  route: string;              // the route the app acted on (the stricter of the AI's and its card's), or what answered instead
  card: string;
  alert: "none" | "review" | "urgent";
  alert_reason: string;
  on_plan: string;
  reason: string;
  plan_review: boolean;
  ticks: Tick[];
  checks: CheckResult[];
  ai: AiUse | null;           // null: answered without the AI (the emergency word check, STOP, DELETE)
  error?: string;
};

/** The language Saathi is told to reply in, worked out as respond() does. */
export const toldLanguage = (test: Pick<ReplyTest, "message" | "language">): Lang => detectLanguage(test.message.trim(), test.language);

export async function runTest(test: ReplyTest, o: { sample: Sample; client: AiClient; image?: Incoming["image"]; model?: string; effort?: string }): Promise<Result> {
  const ai = measured(o.client, o);
  const msg: Incoming = { text: test.message, ...(o.image ? { image: o.image } : {}) };
  const out = await respond(contextFor(test, o.sample), msg, ai.client as unknown as OpenAI, timeOf(test));
  const turn = out.turn;
  const card = turn ? cardById(turn.card) : undefined;
  const e = out.effects;
  const r: Omit<Result, "checks"> = {
    ...about(test),
    reply: out.reply,
    kind: out.kind,
    route: out.kind === "urgent" ? "urgent" : turn ? routeFor(turn.route, card) : out.kind,
    card: card?.id ?? (turn?.card.trim() ? `${turn.card.trim()} (no such card)` : ""),
    alert: e.alert?.severity ?? "none",
    alert_reason: e.alert?.reason ?? "",
    on_plan: e.checkin?.on_plan ?? "n/a",
    reason: e.checkin?.barrier ?? "none",
    plan_review: !!e.request_review,
    ticks: (e.ticks ?? []).map((t) => ({ item: t.item, status: t.status })),
    ai: ai.take(),
  };
  return { ...r, checks: checksFor(test, r) };
}

const about = (test: ReplyTest) => ({ n: test.n, name: test.name, time: test.time, message: test.message, photo: test.photo, good: test.good, earlier: test.earlier, told: toldLanguage(test) });

/** A test that could not run, kept in the run so it shows. */
export function errorResult(test: ReplyTest, error: string): Result {
  return { ...about(test), reply: "", kind: "error", route: "", card: "", alert: "none", alert_reason: "", on_plan: "", reason: "", plan_review: false, ticks: [], checks: [], ai: null, error };
}

// ---- Checks ----

// Words Saathi must never use (CLAUDE.md safety rule 6), plus the Hindi "guarantee" and "from the root" (jad se) promises.
const PROMISE = /\bcur(e|es|ed|ing)\b|\bguarantee[ds]?\b|\brevers(e|es|ed|ing) (your |his |her |the )?diabetes\b|\bget(ting)? off (your |his |her |the )?(medications?|medicines?|tablets)\b|गारंटी|जड़ से|\bjad se\b/i;
type Script = "devanagari" | "kannada" | "latin";
const SCRIPT_FOR: Record<Lang, Script> = { hi: "devanagari", kn: "kannada", hinglish: "latin", en: "latin" };
const SCRIPT_NAME: Record<Script, string> = { devanagari: "Hindi script", kannada: "Kannada script", latin: "English letters" };
export const LANG_NAME: Record<Lang, string> = { hi: "Hindi", kn: "Kannada", hinglish: "Hinglish", en: "English" };

/** The script most of the text is written in. */
export function scriptOf(text: string): Script {
  const count = (re: RegExp) => text.match(re)?.length ?? 0;
  const counts: [Script, number][] = [["devanagari", count(/[\u0900-\u097F]/g)], ["kannada", count(/[\u0C80-\u0CFF]/g)], ["latin", count(/[A-Za-z]/g)]];
  return counts.sort((a, b) => b[1] - a[1])[0][0];
}

const tickKeys = (r: Pick<Result, "ticks">) => r.ticks.map((t) => t.item);
function actual(check: CheckName, r: Omit<Result, "checks">): string {
  switch (check) {
    case "route": return r.route;
    case "alert": return r.alert;
    case "on plan": return r.on_plan;
    case "reason": return r.reason;
    case "plan review": return r.plan_review ? "yes" : "no";
    case "ticks": return r.ticks.length ? tickKeys(r).join(" and ") : "none";
    case "language": return r.told;
  }
}

export function checksFor(test: Pick<ReplyTest, "expect">, r: Omit<Result, "checks">): CheckResult[] {
  const out = test.expect.map(({ check, values }) => {
    const got = actual(check, r);
    const pass = values.some((v) => (check === "ticks" && v !== "none" ? v.split(" and ").every((k) => tickKeys(r).includes(k)) : got === v));
    return { label: `${check} ${values.join(" or ")}`, pass, got };
  });
  if (r.reply) { // on every reply
    const word = r.reply.match(PROMISE)?.[0];
    out.push({ label: "no promise words", pass: !word, got: word ?? "none" });
    const want = SCRIPT_FOR[r.told], got = scriptOf(r.reply);
    out.push({ label: `reply in ${SCRIPT_NAME[want]}`, pass: got === want, got: SCRIPT_NAME[got] });
  }
  return out;
}

// ---- Runs: saved after each run, so the next one can show the replies side by side ----

export type Run = { cases: string; started: string; code: string; model: string; effort: string; results: Result[] };

/** The newest saved run of the same tests file, or null. */
export function lastRun(dir: string, cases: string): Run | null {
  if (!existsSync(dir)) return null;
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".json")).sort().reverse()) {
    try {
      const run = JSON.parse(readFileSync(join(dir, f), "utf8")) as Run;
      if (run.cases === cases && Array.isArray(run.results)) return run;
    } catch { /* not a run file */ }
  }
  return null;
}

const IST = "Asia/Kolkata";
/** 2026-12-21_15-45-10, India time: sorts in time order, for file names. */
export function stamp(d: Date): string {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: IST, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}_${p.hour}-${p.minute}-${p.second}`;
}
const when = (iso: string) => `${new Date(iso).toLocaleString("en-GB", { timeZone: IST, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })} IST`;
export const runLabel = (run: Run) => `${when(run.started)}, code ${run.code}, ${run.model}, effort ${run.effort}`;

export function summary(results: Result[]) {
  const checks = results.flatMap((r) => r.checks);
  const ai = results.map((r) => r.ai).filter((u): u is AiUse => !!u);
  const avg = (f: (u: AiUse) => number) => (ai.length ? Math.round(ai.reduce((s, u) => s + f(u), 0) / ai.length) : 0);
  return {
    passed: checks.filter((c) => c.pass).length, total: checks.length, errors: results.filter((r) => r.error).length,
    calls: ai.length, ms: avg((u) => u.ms), input: avg((u) => u.input), cached: avg((u) => u.cached), output: avg((u) => u.output), thinking: avg((u) => u.thinking),
  };
}

// ---- Words for the screen and the saved report ----

const num = (n: number) => n.toLocaleString("en-IN");
const secs = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
export const checksLine = (r: Result) => r.checks.map((c) => (c.pass ? `✓ ${c.label}` : `✗ ${c.label} (got ${c.got})`)).join(", ");
export const aiLine = (u: AiUse | null) => (u ? `${secs(u.ms)}, ${num(u.input)} tokens in (${num(u.cached)} cached), ${num(u.output)} out (${num(u.thinking)} thinking)` : "no AI call: answered by the code");

export function didLine(r: Result): string {
  const ticks = r.ticks.length ? `ticked ${r.ticks.map((t) => `${t.item} (${t.status})`).join(", ")}` : "no ticks";
  return `route ${r.route}${r.card ? `, card ${r.card}` : ""}, alert ${r.alert}${r.alert_reason ? ` ("${r.alert_reason}")` : ""}, on plan ${r.on_plan}, reason ${r.reason}, plan review ${r.plan_review ? "yes" : "no"}, ${ticks}. Told to reply in ${LANG_NAME[r.told]}.`;
}

export function summaryLines(run: Run, prev: Run | null): string[] {
  const s = summary(run.results);
  const lines = [`Checks: ${s.passed} of ${s.total} passed.${s.errors ? ` ${s.errors} test${s.errors > 1 ? "s" : ""} could not run.` : ""}`];
  const failed = run.results.filter((r) => r.checks.some((c) => !c.pass));
  for (const r of failed) lines.push(`  ${r.n}. ${r.name}: ${r.checks.filter((c) => !c.pass).map((c) => `${c.label} (got ${c.got})`).join(", ")}`);
  if (s.calls) lines.push(`AI: ${s.calls} repl${s.calls > 1 ? "ies" : "y"}, on average ${secs(s.ms)} and ${num(s.input)} tokens in (${num(s.cached)} cached), ${num(s.output)} out (${num(s.thinking)} thinking).`);
  // The last run of the same tests only, so a run of a few tests is not set against a run of all of them.
  const names = new Set(run.results.map((r) => r.name));
  const same = (prev?.results ?? []).filter((r) => names.has(r.name));
  if (prev && same.length) {
    const p = summary(same);
    lines.push(`Last run of the same ${same.length === 1 ? "test" : `${same.length} tests`} (${runLabel(prev)}): ${p.passed} of ${p.total} checks passed${p.calls ? `, on average ${secs(p.ms)} and ${num(p.output)} tokens out (${num(p.thinking)} thinking)` : ""}.`);
  }
  return lines;
}

const quote = (s: string) => s.split("\n").map((l) => `> ${l}`).join("\n");

/** The run as a page to read: each message, Saathi's reply, the good-reply note and the last run's reply. */
export function reportMarkdown(run: Run, prev: Run | null): string {
  const before = new Map((prev?.results ?? []).map((r) => [r.name, r]));
  const parts = [
    `# Saathi reply tests: ${run.cases}`,
    `${runLabel(run)}. Rajendra (TEST), day 9 of a 6-month programme, on Monday 21 Dec 2026 at each test's time.`,
    summaryLines(run, prev).join("\n\n"),
  ];
  for (const r of run.results) {
    const p = before.get(r.name);
    parts.push([
      `## ${r.n}. ${r.name} (${r.time})`,
      ...(r.earlier.length ? [`**Earlier:**\n${quote(r.earlier.map((m) => `${m.from === "saathi" ? "Saathi" : "Client"}: ${m.text}`).join("\n"))}`] : []),
      `**Client:** ${r.message.replace(/\n/g, "  \n")}${r.photo ? `\n\n**Photo:** ${r.photo}` : ""}`,
      r.error ? `**Could not run:** ${r.error}` : `**Saathi:**\n${quote(r.reply)}`,
      `**A good reply:** ${r.good}`,
      ...(r.error ? [] : [`**Checks:** ${checksLine(r)}`, `**Saathi did:** ${didLine(r)}`, `**AI:** ${aiLine(r.ai)}.`]),
      ...(p ? [`**Last run:**\n${p.error ? `> (could not run: ${p.error})` : quote(p.reply)}`] : []),
    ].join("\n\n"));
  }
  parts.push(`Read each reply against its good-reply note: the checks are only half of it.`);
  return `${parts.join("\n\n")}\n`;
}
