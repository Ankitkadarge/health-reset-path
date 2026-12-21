// The answer map in Saathi: the cards themselves, what Saathi is told, and what the app does on each route.
// The AI is faked, so these check the code and the instructions, not the AI's own judgement. No API cost. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { respond, briefFor, type Context } from "../lib/saathi/saathi.js";
import { saathiSystem } from "../lib/saathi/prompt.js";
import { APP_WORDS, CARDS, ROUTE_NAMES, SECTIONS, answerMapBlock, cardById, routeFor, type Route } from "../lib/saathi/answers.js";
import { findRedFlag, urgentReply } from "../lib/saathi/redflags.js";
import { samplePlan, sampleProfile } from "./fixtures.js";

const card = (id: string) => { const c = cardById(id); assert.ok(c, `card ${id}`); return c; };
const routeOf = (c: (typeof CARDS)[number]): Route[] => [c.route, ...(c.also ? [c.also.route] : [])];

// ---- The cards ----

test("every card has a unique id in its section, a known route, examples and what not to say", () => {
  const ids = new Set<string>();
  for (const s of SECTIONS) for (const c of s.cards) {
    assert.match(c.id, new RegExp(`^${s.letter}\\d+$`), c.id);
    assert.ok(!ids.has(c.id), `duplicate ${c.id}`); ids.add(c.id);
    assert.ok(ROUTE_NAMES.includes(c.route), c.id);
    if (c.also) { assert.ok(ROUTE_NAMES.includes(c.also.route), c.id); assert.notEqual(c.also.route, c.route, c.id); assert.match(c.also.when, /^if /, c.id); }
    assert.ok(c.asked.length >= 1 && c.topic.trim(), c.id);
  }
  assert.equal(CARDS.length, 59);
  assert.deepEqual(SECTIONS.map((s) => s.letter).join(""), "ABCDEFGHI");
});

test("urgent cards have no reply of their own: the fixed emergency reply goes out (Decision 3 is open)", () => {
  for (const c of CARDS) {
    if (c.route === "urgent") assert.equal(c.reply, undefined, c.id);
    else assert.ok(c.reply && c.reply.length > 40 && c.reply.length < 450, `${c.id}: model answer missing or too long`);
  }
  assert.deepEqual(CARDS.filter((c) => c.route === "urgent").map((c) => c.id), ["B3", "B4", "E5", "G3"]);
});

test("no model answer promises a cure or a way off medicines", () => {
  for (const c of CARDS) assert.doesNotMatch(c.reply ?? "", /\bcure|guarantee|reverse (your )?diabetes|get off (your )?medic|off (your )?(tablets|medicines?|medication)/i, c.id);
});

test("slots say where to fill them from, and nothing else is in braces", () => {
  for (const c of CARDS) {
    const rest = (c.reply ?? "").replace(/\{(plan|checkins|said): [^{}]+\}/g, "");
    assert.doesNotMatch(rest, /[{}]/, c.id);
  }
});

test("only answers on the tell route say the care team was told", () => {
  // On the answer, review and decline routes no alert goes out, so the answer must not claim one did.
  // A card whose second route is tell (G2) gets the line from the tell route when it applies.
  for (const c of CARDS.filter((c) => c.route !== "urgent"))
    assert[c.route === "tell" ? "match" : "doesNotMatch"](c.reply ?? "", /I've (told|let|passed|shared)[^.]*team/, c.id);
});

test("on the review route the answer offers to ask the care team, and changes nothing itself", () => {
  for (const c of CARDS.filter((c) => routeOf(c).includes("review"))) assert.match(c.reply ?? "", /(I can ask|Shall I ask|like me to ask)[^.?]*(care team|them)|care team[^.]*Shall I\?/, c.id);
});

test("every medicine question goes to the doctor and the care team", () => {
  for (const c of SECTIONS.find((s) => s.letter === "C")!.cards) assert.equal(c.route, "tell", c.id);
  for (const id of ["A12", "A13", "A15", "A16", "B2", "B5", "B6", "B7", "E3", "E4", "E6", "F6"]) assert.equal(card(id).route, "tell", id);
});

test("the stricter route wins: the AI cannot answer away a tell or an urgent card", () => {
  assert.equal(routeFor("answer", card("C2")), "tell");
  assert.equal(routeFor("answer", card("B3")), "urgent");
  assert.equal(routeFor("tell", card("A4")), "tell"); // e.g. G2's second route: low for 2 weeks
  assert.equal(routeFor("decline", card("A4")), "answer");
  assert.equal(routeFor("review", card("A6")), "review");
  assert.equal(routeFor("answer"), "answer");
  assert.equal(cardById(" c2 ")?.id, "C2");
  assert.equal(cardById("Z9"), undefined);
  assert.equal(cardById(""), undefined);
});

// ---- What Saathi is told ----

const ctx: Context = {
  name: "Rajendra (TEST)", language: "hi", plan: samplePlan(), consent: "given", urgent_open: false, history: [], profile: sampleProfile,
  programme: { months: 6, day: 9, plan_version: 2, plan_approved_at: new Date(Date.now() - 2 * 86_400_000).toISOString() },
};
const sys = saathiSystem(briefFor(ctx, "hi"));

test("Saathi is told: plan first, then the answer map, and no longer sends every health question to the doctor", () => {
  assert.doesNotMatch(sys, /For ANY question about medicines, symptoms, tests or results/);
  assert.match(sys, /Plan first: when their approved plan covers the question, answer from it/);
  assert.match(sys, /Then the answer map below\. Its answers are approved for every client/);
  assert.match(sys, /Do not send a question the map answers to their doctor/);
  assert.match(sys, /tell: give the safe, general part, say kindly that their doctor is the right person for the rest, say you have told their care team, and set flag_for_review/);
  assert.match(sys, /What their own result or reading means, and whether it is good, bad, normal or high, is for their doctor/);
  assert.match(sys, /Every question about their own medicines takes the tell route/);
  assert.match(sys, /Never use the words cure, guaranteed, reverse diabetes, or get off medication/);
});

test("Saathi is told every card, with its route, examples and model answer, slots marked", () => {
  for (const c of CARDS) {
    assert.ok(sys.includes(`${c.id} ${c.topic}. Route: ${c.route}`), c.id);
    for (const a of c.asked) assert.ok(sys.includes(a), `${c.id}: ${a}`);
  }
  assert.match(sys, /A4 Fruit, mango and banana\. Route: answer\.\nAsked like: Can I eat mango\? \| Kela kha sakta hoon\?/);
  assert.match(sys, /Answer: Yes, whole fruit is good for you, even with diabetes\. Your plan has \[from their plan: e\.g\. 1 fruit a day as a snack\]/);
  assert.match(sys, /A6 Portions and feeling hungry\. Route: answer, then review if hungry most days\./);
  assert.match(sys, /B3 Low sugar.*Route: urgent\.\n.*\nAnswer: none from you\. The app sends the emergency reply\./);
  assert.doesNotMatch(sys, /\{(plan|checkins|said):/);
  assert.doesNotMatch(sys, /Tele-MANAS|tablespoon/); // red-flag replies wait on Decision 3
});

test("the map is the same for every client, ahead of what is personal, so it can be cached", () => {
  const other = saathiSystem(briefFor({ ...ctx, name: "Asha Rao", language: "kn", plan: { other: true }, profile: null, programme: null }, "kn"));
  let same = 0;
  while (same < sys.length && sys[same] === other[same]) same++;
  assert.ok(same >= sys.indexOf("About this client"), "everything before the client's part is shared");
  assert.ok(sys.indexOf(answerMapBlock()) > 0 && sys.indexOf(answerMapBlock()) < same);
});

test("Saathi names the app's tabs and buttons in the client's app language, the way the app shows them", () => {
  assert.match(sys, /tabs "चैट", "आज", "मेरा प्लान" and "प्रगति"; the "आपकी जानकारी और विकल्प" section at the bottom, with the "संदेश बंद करें" and "मेरी जानकारी मिटाएँ" buttons/);
  const app = readFileSync(new URL("../web/lib/app-i18n.ts", import.meta.url), "utf8");
  const client = readFileSync(new URL("../web/lib/client-i18n.ts", import.meta.url), "utf8");
  const all = (src: string, re: RegExp) => [...src.matchAll(re)].map((m) => m.slice(1));
  const w = (["en", "hi", "kn"] as const).map((l) => APP_WORDS[l]);
  assert.deepEqual(all(app, /tabs: \{ chat: "([^"]+)", today: "([^"]+)", plan: "([^"]+)", progress: "([^"]+)" \}/g), w.map((x) => [x.chat, x.today, x.plan, x.progress]));
  assert.deepEqual(all(app, /detailsAndChoices: "([^"]+)"/g), w.map((x) => [x.details]));
  assert.deepEqual(all(client, /\bstop: "([^"]+)"/g), w.map((x) => [x.stop]));
  assert.deepEqual(all(client, /\bdel: "([^"]+)"/g), w.map((x) => [x.del]));
});

// ---- What the app does on each route (fake AI) ----

const noAI = { responses: { parse: () => { throw new Error("AI must not be called"); } } } as never;
const turn = (o: Record<string, unknown> = {}) => ({
  intent: "plan_question", card: "", route: "answer", reply: "Haan, aam kha sakte hain.", on_plan: "n/a", assessment_notes: "", barrier: "none", barrier_detail: "",
  plan_change_request: false, flag_for_review: false, review_reason: "", red_flag: false, red_flag_reason: "", done_items: [], partly_items: [], ...o,
});
const fakeAI = (answer: object) => ({ responses: { parse: async () => ({ output_parsed: answer, output_text: "" }) } }) as never;

test("answer: \"Can I eat mango?\" gets Saathi's answer, logged, with no alert", async () => {
  const o = await respond(ctx, { text: "Aam kha sakta hoon?" }, fakeAI(turn({ card: "A4", assessment_notes: "Asked about mango" })));
  assert.equal(o.kind, "coaching");
  assert.equal(o.reply, "Haan, aam kha sakte hain.");
  assert.equal(o.effects.alert, undefined);
  assert.equal(o.effects.checkin?.notes, "Asked about mango");
});

test("tell: \"Can I stop metformin?\" always alerts the care team, even if the AI forgot to flag it", async () => {
  const o = await respond(ctx, { text: "Sugar normal hai, metformin band kar doon?" }, fakeAI(turn({ intent: "medication", card: "C2", route: "answer" })));
  assert.equal(o.kind, "coaching");
  assert.equal(o.effects.alert?.severity, "review");
  assert.equal(o.effects.alert?.reason, "Wanting to stop or reduce a medicine (answer card C2)");
  assert.match(o.effects.alert?.message_excerpt ?? "", /metformin band/);
  const said = await respond(ctx, { text: "Can I stop metformin now?" }, fakeAI(turn({ intent: "medication", card: "c2", route: "tell", flag_for_review: true, review_reason: "Asked to stop metformin" })));
  assert.equal(said.effects.alert?.reason, "Asked to stop metformin (answer card C2)");
  const noCard = await respond(ctx, { text: "Is my new tablet OK with tea?" }, fakeAI(turn({ intent: "medication", route: "tell" })));
  assert.equal(noCard.effects.alert?.reason, "medication");
});

test("review: Saathi only offers, and a review starts once the client says yes", async () => {
  const offer = await respond(ctx, { text: "Gym join kar loon?" }, fakeAI(turn({ intent: "movement", card: "D6", route: "review" })));
  assert.equal(offer.effects.request_review, undefined);
  assert.equal(offer.effects.alert, undefined);
  const yes = await respond(ctx, { text: "Haan, team se pooch lo" }, fakeAI(turn({ intent: "plan_question", card: "D6", route: "review", plan_change_request: true })));
  assert.match(yes.effects.request_review?.note ?? "", /team se pooch lo/);
});

test("decline: off-topic and someone else's health log nothing and alert no one", async () => {
  const cricket = await respond(ctx, { text: "Aaj match kaun jeeta?" }, fakeAI(turn({ intent: "off_topic", card: "I1", route: "decline" })));
  assert.equal(cricket.kind, "coaching");
  assert.deepEqual(cricket.effects, {});
  const wife = await respond(ctx, { text: "Meri wife ko bhi sugar hai, usko kya khana chahiye?" }, fakeAI(turn({ intent: "medical_question", card: "I2", route: "decline" })));
  assert.deepEqual(wife.effects, {});
});

test("urgent: a card or route the AI marks urgent gets the emergency reply and an urgent alert", async () => {
  const o = await respond(ctx, { text: "kuch ajeeb sa lag raha hai, haath thande" }, fakeAI(turn({ intent: "medical_question", card: "B3", route: "answer", reply: "Rest a little." })));
  assert.equal(o.kind, "urgent");
  assert.equal(o.reply, urgentReply("hinglish"));
  assert.equal(o.effects.urgent, true);
  assert.equal(o.effects.alert?.severity, "urgent");
  assert.equal(o.effects.alert?.reason, "Low sugar: below 70, or shaky, sweaty, confused (answer card B3)");
  assert.equal(o.effects.checkin, undefined);
  const byRoute = await respond(ctx, { text: "something feels very wrong" }, fakeAI(turn({ route: "urgent", red_flag_reason: "Sounds unwell" })));
  assert.equal(byRoute.kind, "urgent");
  assert.equal(byRoute.effects.alert?.reason, "Sounds unwell");
});

test("an unknown card id is ignored", async () => {
  const o = await respond(ctx, { text: "Aaj lunch mein kya hai?" }, fakeAI(turn({ card: "Z9", flag_for_review: true, review_reason: "Check" })));
  assert.equal(o.kind, "coaching");
  assert.equal(o.effects.alert?.reason, "Check");
});

// ---- The emergency word check and the map's own examples ----

test("every red-flag example in the map gets the emergency reply before any AI", async () => {
  for (const c of CARDS.filter((c) => c.route === "urgent"))
    for (const text of c.asked) {
      const o = await respond(ctx, { text }, noAI);
      assert.equal(o.kind, "urgent", `${c.id}: ${text}`);
      assert.equal(o.effects.alert?.severity, "urgent");
    }
});

// Decision 2 is open: the word check stays as strict as it is. These still get the emergency reply, and the founder may
// choose a "check first" question for such soft words instead.
const STRICT_FOR_NOW = [
  "Karela juice se sugar kam hoti hai?", // card A16: asks whether karela lowers sugar
  "I am confused about how many rotis to eat",
  "I was sweating a lot on my evening walk",
  "Walk ke baad bahut pasina aaya, achha laga",
  "Thoda ghabrahat ho rahi hai kal ke test ke liye",
  "Last month my sugar was 320, now 180",
];

test("the map's other examples reach Saathi's answers, apart from the soft words Decision 2 is about", () => {
  for (const c of CARDS.filter((c) => c.route !== "urgent"))
    for (const text of c.asked) if (!STRICT_FOR_NOW.includes(text)) assert.equal(findRedFlag(text), null, `${c.id}: ${text}`);
});

test("Decision 2 is open: soft words still get the emergency reply", () => {
  for (const text of STRICT_FOR_NOW) assert.ok(findRedFlag(text), text);
});
