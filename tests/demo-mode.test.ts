// Demo mode (founder's decision, 22 Dec 2026): a client's first plan goes to them as soon as the AI has drafted it,
// labelled as a demo plan, made by AI and not reviewed by a clinician. Only for clients who agreed to the demo wording.
// The database rules are in supabase/migrations/20261222200000_demo_plans.sql (checked there on a copy of the data).
// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { consentVersion, ENROL_CONSENT_VERSION } from "../web/lib/enrol-schema.js";
import { APPROVAL_POINT, START } from "../web/lib/start-i18n.js";
import { CLIENT } from "../web/lib/client-i18n.js";
import { APP, waitingSteps } from "../web/lib/app-i18n.js";
import { DEMO_PLAN_NOTE, saathiSystem } from "../web/lib/saathi/prompt.js";
import { briefFor } from "../web/lib/saathi/saathi.js";
import { hasBannedWording } from "../web/lib/planner/checks.js";
import { samplePlan } from "./fixtures.js";

const LANGS = ["en", "hi", "kn"] as const;
// Words that claim a clinician approved or checked the plan, in each language.
const APPROVED = { en: /approves|approved|checks and/i, hi: /मंज़ूर/, kn: /ಅನುಮೋದ/ };
// Words that say a doctor, dietitian or clinician is checking the plan, in each language.
const CHECKING = { en: /clinician|doctor|dietitian/i, hi: /डॉक्टर|डायटीशियन|जाँच/, kn: /ವೈದ್ಯ|ಆಹಾರ ತಜ್ಞ|ಪರಿಶೀಲ/ };

test("the consent records whether the person agreed to the demo wording", () => {
  assert.equal(consentVersion(false), ENROL_CONSENT_VERSION);
  assert.equal(consentVersion(true), `${ENROL_CONSENT_VERSION}+demo`);
  assert.ok(consentVersion(true).length <= 60); // the database keeps 60 characters
});

test("demo mode swaps the 'a clinician approves every plan' consent line for an honest one, in every language", () => {
  for (const l of LANGS) {
    const t = START[l];
    assert.match(t.consentPoints[APPROVAL_POINT], APPROVED[l], `${l}: consentPoints[${APPROVAL_POINT}] is the approval line`);
    for (const text of [t.demo.consentApproval, t.demo.note, t.demo.doneText]) {
      assert.doesNotMatch(text, APPROVED[l], `${l}: demo text must not claim approval: ${text}`);
      assert.match(text, /AI/, `${l}: says the plan is made by AI`);
      assert.equal(hasBannedWording(text), false);
    }
  }
});

test("the client app labels a demo plan without anyone's name", () => {
  for (const l of LANGS) {
    const a = CLIENT[l].app;
    assert.match(a.demoPlan, /\{date\}/);
    assert.doesNotMatch(a.demoPlan, /\{name\}/);
    assert.doesNotMatch(a.demoPlan, APPROVED[l]);
    assert.doesNotMatch(a.waitingDemo, APPROVED[l]);
  }
});

test("while the AI makes a demo plan, the waiting screen's steps don't say a clinician is checking it", () => {
  for (const l of LANGS) {
    assert.match(waitingSteps(APP[l], false)[1], CHECKING[l], `${l}: without demo mode, a clinician checks the plan`);
    const demo = waitingSteps(APP[l], true);
    assert.equal(demo.length, 3);
    for (const s of demo) assert.doesNotMatch(s, CHECKING[l], `${l}: a demo step claims a check: ${s}`);
    assert.match(demo[1], /AI/, `${l}: says the AI makes it`);
    assert.equal(hasBannedWording(demo[1]), false);
  }
});

test("Saathi is told when the plan is a demo plan, and never otherwise", () => {
  const ctx = { name: "Rajendra (TEST)", language: "en", plan: samplePlan(), consent: "given" as const, urgent_open: false, history: [],
    programme: { months: 6, day: 1, plan_version: 1, plan_approved_at: "2026-12-22T10:00:00Z", plan_demo: true } };
  const demo = briefFor(ctx, "en");
  assert.equal(demo.plan_demo, true);
  assert.ok(saathiSystem(demo).includes(DEMO_PLAN_NOTE));
  const usual = briefFor({ ...ctx, programme: { ...ctx.programme, plan_demo: false } }, "en");
  assert.ok(!saathiSystem(usual).includes(DEMO_PLAN_NOTE));
  assert.match(DEMO_PLAN_NOTE, /never say or suggest that a doctor, dietitian or clinician approved/);
});

test("the database rules: demo release only with the switch on, demo consent, a first draft and the bot key", () => {
  const sql = readFileSync(new URL("../supabase/migrations/20261222200000_demo_plans.sql", import.meta.url), "utf8");
  const release = sql.slice(sql.indexOf("function public.planner_release_demo"), sql.indexOf("revoke all on function public.planner_release_demo"));
  for (const rule of ["private.bot_ok(p_key)", "private.demo_plans_on()", "v.version <> 1", "v.review_id is not null", "not like '%+demo'", "v.status <> 'draft'"])
    assert.ok(release.includes(rule), `release checks ${rule}`);
  const guard = sql.slice(sql.indexOf("function public.guard_plan_approval"), sql.indexOf("-- 4."));
  assert.match(guard, /new\.approved_by := null; new\.approver_name := null; new\.approver_reg_no := null; new\.approved_at := now\(\);\n    return new;/);
  assert.match(guard, /current_setting\('hrp\.demo_release', true\)/);
  assert.match(guard, /me\.role <> 'clinician'/); // clinicians' approval rule unchanged
  assert.match(sql, /grant execute on function public\.planner_release_demo\(text, uuid\) to anon;/);
  assert.match(sql, /update private\.settings set value = 'false'/); // how to switch it off is written down
});

test("the home page has a demo note in every language, honest and without banned wording", async () => {
  const { LANDING } = await import("../web/lib/landing-i18n.js");
  for (const l of LANGS) {
    const note = LANDING[l].demoNote;
    assert.match(note, /AI/);
    assert.doesNotMatch(note, APPROVED[l]);
    assert.equal(hasBannedWording(note), false);
  }
});

test("the home page's demo note goes under each list item that promises a clinician's approval", async () => {
  const { APPROVAL_CLAIMS } = await import("../web/lib/landing-i18n.js");
  const { DICTS } = await import("../web/lib/i18n.js");
  // Step 4 promises that a clinician approves every change after a review: still true in demo mode, where only
  // first plans skip the review.
  const stillTrue = { step: 3, promise: -1, include: -1 };
  for (const l of LANGS) {
    const t = DICTS[l];
    const lists = {
      step: t.steps.items.map((s) => `${s.title} ${s.body}`),
      promise: t.safety.items,
      include: t.programmes.includes,
    };
    for (const name of ["step", "promise", "include"] as const) {
      lists[name].forEach((text, i) => {
        if (i === APPROVAL_CLAIMS[name]) assert.match(text, APPROVED[l], `${l}: ${name} ${i} is where the page puts the note`);
        else if (i !== stillTrue[name]) assert.doesNotMatch(text, APPROVED[l], `${l}: ${name} ${i} promises approval with no note`);
      });
    }
    // The top of the page has its own note, after the button: it covers the first point.
    assert.match(t.hero.points[0], APPROVED[l]);
  }
});
