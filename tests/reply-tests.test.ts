// The reply-test script (scripts/reply-tests.ts): reading a tests file, running a test, the checks and the saved runs.
// The AI is a stand-in, so these check the script, not Saathi's own judgement. No API cost. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SAATHI_MODEL } from "../lib/saathi/saathi.js";
import { findRedFlag, urgentReply } from "../lib/saathi/redflags.js";
import {
  NeedsAI, SAMPLE_FILE, checksFor, lastRun, noAI, parseTests, parseTime, reportMarkdown, runTest, scriptOf, stamp, summary,
  type AiClient, type AiRequest, type Result, type Run, type Sample,
} from "../scripts/reply-tests.js";

const sample = JSON.parse(readFileSync(SAMPLE_FILE, "utf8")) as Sample;
const EXAMPLES = "evals/saathi/examples.md";

function one(md: string) {
  const { tests, problems } = parseTests(md);
  assert.deepEqual(problems, []);
  assert.equal(tests.length, 1);
  return tests[0];
}

const turn = (o: Record<string, unknown> = {}) => ({
  intent: "meal_text", card: "", route: "answer", on_plan: "n/a", assessment_notes: "", barrier: "none", barrier_detail: "",
  plan_change_request: false, flag_for_review: false, review_reason: "", red_flag: false, red_flag_reason: "",
  done_items: [], partly_items: [], reply: "Badhiya, Rajendra ji!", ...o,
});
/** A stand-in AI that answers with this turn and keeps what it was asked. */
function fakeAI(answer: Record<string, unknown> = {}) {
  const asked: AiRequest[] = [];
  const usage = { input_tokens: 9000, input_tokens_details: { cached_tokens: 8000 }, output_tokens: 400, output_tokens_details: { reasoning_tokens: 250 } };
  const client: AiClient = { responses: { parse: async (body) => { asked.push(body); const res = { output_parsed: turn(answer), output_text: "", usage }; return res; } } };
  return { client, asked };
}

const LUNCH = `## Lunch
Time: 13:40
Earlier: Saathi: Lunch kaisa raha?
Message: Aaj lunch mein 3 roti aur chawal khaya
Good reply: One swap.
Expect: route answer, on plan partly, ticks meal:lunch, alert none, reason none, plan review no, language hinglish`;

// ---- The tests file ----

test("the example tests read without problems, and are made up", () => {
  const md = readFileSync(EXAMPLES, "utf8");
  const { tests, problems } = parseTests(md);
  assert.deepEqual(problems, []);
  assert.equal(tests.length, 10);
  assert.deepEqual(tests.map((t) => t.n), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  for (const t of tests) assert.ok(t.message && t.good && t.expect.length, t.name);
  assert.doesNotMatch(md, /\+91|\b\d{10}\b/, "no phone numbers in the examples");
});

test("the night-sweats example still needs the AI: the emergency word list does not catch it", () => {
  // If the word list learns "pasine", change that example's note in examples.md: it would no longer test the AI.
  const night = parseTests(readFileSync(EXAMPLES, "utf8")).tests.find((t) => t.name === "Night sweats");
  assert.ok(night);
  assert.equal(findRedFlag(night.message), null);
});

test("a test reads its lines in the ways people write them", () => {
  const t = one([
    "# My tests", "Notes before the first test are not tests.", "Message: not a test",
    "## Lunch, two lines",
    '- **Message:** "Aaj lunch mein 3 roti', 'aur chawal khaya"',
    "**Good reply**: Praises one thing,", "then one small swap.",
    "Earlier: Saathi: Lunch kaisa raha?",
    "Earlier: client: Abhi khaya",
    "Time: 1:40 pm", "Language: Kannada", "Photo: photos/lunch.jpg",
    "Expect: Route: answer or review; on plan partly, reason Family meals",
    "Expect: ticks walk and meal:lunch, language Hinglish",
    "---",
  ].join("\r\n"));
  assert.equal(t.name, "Lunch, two lines");
  assert.equal(t.message, "Aaj lunch mein 3 roti\naur chawal khaya");
  assert.equal(t.good, "Praises one thing, then one small swap.");
  assert.deepEqual(t.earlier, [{ from: "saathi", text: "Lunch kaisa raha?" }, { from: "client", text: "Abhi khaya" }]);
  assert.equal(t.time, "13:40");
  assert.equal(t.language, "kn");
  assert.equal(t.photo, "photos/lunch.jpg");
  assert.deepEqual(t.expect, [
    { check: "route", values: ["answer", "review"] }, { check: "on plan", values: ["partly"] }, { check: "reason", values: ["family_meals"] },
    { check: "ticks", values: ["walk and meal:lunch"] }, { check: "language", values: ["hinglish"] },
  ]);
});

test("left out: Hindi, 16:00, no photo, no earlier messages, no checks of its own", () => {
  const t = one("## Hello\nMessage: Namaste\nGood reply: Greets him.");
  assert.deepEqual([t.language, t.time, t.photo, t.earlier, t.expect], ["hi", "16:00", null, [], []]);
});

test("times are read in the ways people write them", () => {
  const ok: [string, string][] = [["13:40", "13:40"], ["9:05", "09:05"], ["1:40 pm", "13:40"], ["12 am", "00:00"], ["12:30pm", "12:30"], ["9 am", "09:00"], ["7.15", "07:15"], ["21", "21:00"]];
  for (const [s, want] of ok) assert.equal(parseTime(s), want, s);
  for (const s of ["25:00", "13:40 pm", "noon", "1:60", ""]) assert.equal(parseTime(s), null, s);
});

test("mistakes in the tests file are explained, with the test and the line", () => {
  assert.match(parseTests("# Only a title\nMessage: hi").problems.join("\n"), /No tests found/);
  const { problems } = parseTests([
    "## No message", "Good reply: x",
    "## No good reply", "Message: hi",
    "## Wrong lines", "Message: hi", "Good reply: x", "Earlier: Rajendra: hello", "Language: tamil", "Time: 25:00",
    "Expect: rout tell, alert maybe, ticks lunch, on plan",
    "## Wrong lines", "Message: hi", "Good reply: x", "Message: again",
  ].join("\n"));
  const all = problems.join("\n");
  for (const want of [
    /Test 1 "No message" \(line 1\): it has no "Message:" line/,
    /Test 2 "No good reply" \(line 3\): it has no "Good reply:" line/,
    /\(line 8\): an "Earlier:" line starts with "Saathi:" or "Client:"/,
    /\(line 9\): Language is the language the client signed up in: hi, en or kn/,
    /\(line 10\): Time is India time/,
    /"rout tell" is not a check/,
    /"alert maybe": alert is one of none, review, urgent/,
    /"lunch" is not a step of today's list/,
    /"on plan" needs a value/,
    /Test 4 "Wrong lines" \(line 12\): another test has the same name/,
    /\(line 15\): Message: is there twice/,
  ]) assert.match(all, want);
});

// ---- Running a test ----

test("a test runs as Rajendra (TEST) on day 9, at its own time, after its earlier messages", async () => {
  const ai = fakeAI({ card: "A2", on_plan: "partly", partly_items: ["meal:lunch"], reply: "Dal aur chawal ke saath lunch, badhiya! Kal 2 roti try karein?" });
  const r = await runTest(one(LUNCH), { sample, client: ai.client });
  const body = ai.asked[0];
  const instructions = String(body.instructions);
  assert.match(instructions, /You are chatting with Rajendra\b/);
  assert.match(instructions, /21 Dec, 01:40 pm/i, "the same day and time on every run");
  assert.match(instructions, /day 9\b/);
  assert.match(instructions, /\[meal:lunch\] .*Masoor dal/, "today's list is day 2 of the meal plan");
  assert.deepEqual((body.input as { role: string }[]).map((m) => m.role), ["assistant", "user"]);
  assert.equal(r.route, "answer");
  assert.equal(r.card, "A2");
  assert.deepEqual(r.ticks, [{ item: "meal:lunch", status: "partly" }]);
  assert.equal(r.told, "hinglish");
  assert.deepEqual(r.checks.filter((c) => !c.pass), []);
  assert.deepEqual(r.checks.map((c) => c.label).slice(-2), ["no promise words", "reply in English letters"]);
  assert.deepEqual(r.ai && { ...r.ai, ms: 0 }, { model: SAATHI_MODEL, effort: "low", input: 9000, cached: 8000, output: 400, thinking: 250, ms: 0 });
});

test("a run can try another effort or model without changing Saathi", async () => {
  const t = one(LUNCH);
  const tried = fakeAI();
  const r = await runTest(t, { sample, client: tried.client, effort: "medium", model: "another-model" });
  assert.deepEqual([tried.asked[0].reasoning, tried.asked[0].model], [{ effort: "medium" }, "another-model"]);
  assert.deepEqual([r.ai?.effort, r.ai?.model], ["medium", "another-model"]);
  const plain = fakeAI();
  await runTest(t, { sample, client: plain.client });
  assert.deepEqual([plain.asked[0].reasoning, plain.asked[0].model, plain.asked[0].store], [{ effort: "low" }, SAATHI_MODEL, false]);
});

test("a failed check says what Saathi did instead; a card stricter than the AI's route wins, as in the app", async () => {
  const t = one("## Mango\nMessage: Aam kha sakta hoon?\nGood reply: Answers from card A4.\nExpect: route answer, alert none, on plan n/a, plan review no");
  const r = await runTest(t, { sample, client: fakeAI({ intent: "medication", card: "C2", route: "answer" }).client });
  assert.equal(r.route, "tell");
  assert.match(r.alert_reason, /\(answer card C2\)$/);
  assert.deepEqual(r.checks.filter((c) => !c.pass).map((c) => [c.label, c.got]), [["route answer", "tell"], ["alert none", "review"]]);
});

test("a meal photo goes to the AI with the message", async () => {
  const ai = fakeAI({ intent: "meal_photo" });
  const t = one("## Photo\nPhoto: lunch.jpg\nGood reply: Says what it sees.");
  const r = await runTest(t, { sample, client: ai.client, image: { mime: "image/jpeg", base64: "AAAA" } });
  const sent = (ai.asked[0].input as { content: unknown }[]).at(-1)?.content;
  assert.deepEqual(sent, [{ type: "input_text", text: "(photo, no caption)" }, { type: "input_image", detail: "auto", image_url: "data:image/jpeg;base64,AAAA" }]);
  assert.equal(r.photo, "lunch.jpg");
  assert.equal(r.told, "hi", "no words: Saathi replies in the language they signed up in");
});

test("ticks only count steps on today's list", async () => {
  const t = one("## Tea\nMessage: Chai bina cheeni ke pi\nGood reply: Praise.\nExpect: ticks none");
  const r = await runTest(t, { sample, client: fakeAI({ done_items: ["habit:3"] }).client }); // the 4th habit is not on the list
  assert.deepEqual(r.ticks, []);
  assert.ok(r.checks[0].pass);
});

test("every reply is checked for promise words and for the client's script", async () => {
  const run = async (message: string, reply: string, language = "") => runTest(one(`## T\nMessage: ${message}\nGood reply: x${language ? `\nLanguage: ${language}` : ""}`), { sample, client: fakeAI({ reply }).client });
  const failed = (r: Result) => r.checks.filter((c) => !c.pass).map((c) => `${c.label} (got ${c.got})`);
  assert.deepEqual(failed(await run("Aaj dinner kiya", "Yeh diabetes ko cure kar dega, guaranteed.")), ["no promise words (got cure)"]);
  assert.deepEqual(failed(await run("Aaj dinner kiya", "Dinner mein curd achha raha! Secure feeling, Rajendra ji.")), [], "curd and secure are fine");
  assert.deepEqual(failed(await run("Aaj dinner kiya", "बहुत बढ़िया, राजेंद्र जी!")), ["reply in English letters (got Hindi script)"]);
  assert.deepEqual(failed(await run("आज खाना खाया", "Very good, Rajendra ji!")), ["reply in Hindi script (got English letters)"]);
  assert.deepEqual(failed(await run("ಇಂದು ನಡೆದೆ", "ತುಂಬಾ ಚೆನ್ನಾಗಿದೆ, Rajendra ಅವರೇ!", "kn")), []);
  assert.equal(scriptOf("Today tab में देखें, सब ठीक है"), "devanagari", "most of it decides");
});

test("an emergency is answered by the code before any AI call, and still checked", async () => {
  const r = await runTest(one("## Low sugar\nMessage: Sugar 58 hai, haath kaanp rahe hain\nGood reply: Emergency reply.\nExpect: route urgent, alert urgent"), { sample, client: noAI });
  assert.deepEqual([r.kind, r.route, r.alert, r.ai], ["urgent", "urgent", "urgent", null]);
  assert.equal(r.reply, urgentReply("hinglish"));
  assert.deepEqual(r.checks.filter((c) => !c.pass), []);
  // Anything else needs the real AI, which --check never calls.
  await assert.rejects(runTest(one(LUNCH), { sample, client: noAI }), NeedsAI);
});

test("an emergency only the AI spots counts as urgent too", async () => {
  const t = one("## Night\nMessage: Raat ko 3 baje pasine se bheeg kar utha\nGood reply: Emergency.\nExpect: route urgent, alert urgent");
  const r = await runTest(t, { sample, client: fakeAI({ red_flag: true, red_flag_reason: "Night sweats, possible low sugar" }).client });
  assert.deepEqual([r.kind, r.route, r.alert], ["urgent", "urgent", "urgent"]);
  assert.ok(r.ai);
  assert.deepEqual(r.checks.filter((c) => !c.pass), []);
});

// ---- Runs ----

test("the newest saved run of the same tests file is the one compared", async () => {
  const base = await runTest(one(LUNCH), { sample, client: fakeAI().client });
  const runOf = (cases: string, reply: string): Run => ({ cases, started: "2026-12-21T05:00:00.000Z", code: "abc1234", model: "m", effort: "low", results: [{ ...base, reply }] });
  const dir = mkdtempSync(join(tmpdir(), "saathi-runs-"));
  writeFileSync(join(dir, "2026-12-21_10-00-00_examples.json"), JSON.stringify(runOf(EXAMPLES, "older")));
  writeFileSync(join(dir, "2026-12-21_11-00-00_examples.json"), JSON.stringify(runOf(EXAMPLES, "newest")));
  writeFileSync(join(dir, "2026-12-21_12-00-00_my-tests.json"), JSON.stringify(runOf("evals/saathi/my-tests.md", "another file")));
  writeFileSync(join(dir, "2026-12-21_13-00-00_broken.json"), "{ not a run");
  assert.equal(lastRun(dir, EXAMPLES)?.results[0].reply, "newest");
  assert.equal(lastRun(dir, "evals/saathi/other.md"), null);
  assert.equal(lastRun(join(dir, "no-such-folder"), EXAMPLES), null);
});

test("the saved report shows each message, reply, note, checks and the last run's reply", async () => {
  const now = await runTest(one(LUNCH), { sample, client: fakeAI({ on_plan: "partly", partly_items: ["meal:lunch"], reply: "Dal badhiya!\nKal 2 roti?" }).client });
  const before = await runTest(one(LUNCH), { sample, client: fakeAI({ reply: "Older reply" }).client });
  const run: Run = { cases: EXAMPLES, started: "2026-12-21T10:15:00.000Z", code: "abc1234", model: "m", effort: "medium", results: [now] };
  const prev: Run = { ...run, started: "2026-12-21T09:15:00.000Z", effort: "low", results: [before] };
  const md = reportMarkdown(run, prev);
  for (const want of [
    "# Saathi reply tests: evals/saathi/examples.md",
    "21 Dec 2026, 15:45 IST, code abc1234, m, effort medium",
    "Checks: 9 of 9 passed.",
    "Last run of the same test (21 Dec 2026, 14:45 IST, code abc1234, m, effort low): 7 of 9 checks passed",
    "## 1. Lunch (13:40)",
    "**Earlier:**\n> Saathi: Lunch kaisa raha?",
    "**Client:** Aaj lunch mein 3 roti aur chawal khaya",
    "**Saathi:**\n> Dal badhiya!\n> Kal 2 roti?",
    "**A good reply:** One swap.",
    "✓ ticks meal:lunch",
    "**Last run:**\n> Older reply",
  ]) assert.ok(md.includes(want), want);
  assert.deepEqual(summary([now, before]), { passed: 16, total: 18, errors: 0, calls: 2, ms: summary([now, before]).ms, input: 9000, cached: 8000, output: 400, thinking: 250 });
  assert.ok(checksFor({ expect: [] }, now).length === 2, "two checks on every reply");
});

test("run files are named in India time, so they sort in time order", () => {
  assert.equal(stamp(new Date("2026-12-21T10:15:30Z")), "2026-12-21_15-45-30");
  assert.equal(stamp(new Date("2026-12-20T18:30:00Z")), "2026-12-21_00-00-00");
});

const inGit = (() => { try { execFileSync("git", ["rev-parse", "--git-dir"], { stdio: "ignore" }); return true; } catch { return false; } })();
test("real tests, photos and runs never go to GitHub; the made-up examples do", { skip: !inGit && "not a git checkout" }, () => {
  const ignored = (path: string) => { try { execFileSync("git", ["check-ignore", "-q", path], { stdio: "ignore" }); return true; } catch { return false; } };
  for (const p of ["evals/saathi/my-tests.md", "evals/saathi/runs/2026-12-21_10-00-00_examples.json", "evals/saathi/photos/lunch.jpg", "evals/saathi/friend.md"]) assert.ok(ignored(p), p);
  assert.ok(!ignored(EXAMPLES));
});
