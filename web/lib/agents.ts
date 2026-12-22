// The AI agents at work on real records: the planner drafts a first plan after enrolment, the review agent
// checks progress and drafts an adjusted plan, and Saathi welcomes each new client once, writes the first
// message of each day (with today's list) and the short report at the end of the day.
// Server only. They reach the database through narrow functions that check the bot key (SAATHI_BOT_KEY),
// never with a service-role key. Every plan they write is a DRAFT: only a clinician can approve it.
import "server-only";
import { draftPlan } from "@/lib/planner/draft";
import { reviewPlan } from "@/lib/planner/review";
import { adherence, type CheckinLite } from "@/lib/planner/adherence";
import { daysSince, istDate } from "@/lib/planner/day";
import { dailyOpener, openerFallback } from "@/lib/saathi/opener";
import { firstName, todaysItems } from "@/lib/saathi/saathi";
import { welcomeText } from "@/lib/saathi/welcome";
import { dayItems, type Tick } from "@/lib/saathi/checklist";
import { fallbackWords, reportText, reportWords } from "@/lib/saathi/report";
import { weeklyTarget } from "@/lib/saathi/brief";
import { supabasePublic } from "@/lib/supabase-server";
import { toSaathiContext, type Ctx } from "@/lib/saathi-inbox";

export type ReviewTrigger = "day7" | "day15" | "day30" | "monthly" | "low_adherence" | "client" | "staff";

function botKey(): string {
  const k = process.env.SAATHI_BOT_KEY;
  if (!k) throw new Error("SAATHI_BOT_KEY is not set on the server");
  return k;
}
const errText = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 300);

type PlannerCtx = {
  signup_id: string; first_name: string; language: string; age: number | null; status: string; urgent_open: boolean;
  programme_months: number | null; programme_start: string | null; profile: Record<string, unknown> | null;
  plan: { id: string; version: number; plan: unknown; approved_at: string } | null; draft_waiting: boolean;
  checkins: CheckinLite[]; client_messages: string[]; reviews: unknown[];
};

async function plannerContext(signupId: string, days: number): Promise<PlannerCtx | null> {
  const { data, error } = await supabasePublic().rpc("planner_context", { p_key: botKey(), p_signup_id: signupId, p_days: days });
  if (error) throw new Error(error.message);
  return data as PlannerCtx | null;
}

/** Puts a "please look" alert on the staff page. Never throws: it is the last resort when something else failed. */
export async function alertStaff(signupId: string, reason: string, excerpt = ""): Promise<void> {
  try {
    const { error } = await supabasePublic().rpc("saathi_record", { p_key: botKey(), p_signup_id: signupId,
      p: { alert: { severity: "review", reason: reason.slice(0, 500), message_excerpt: excerpt.slice(0, 500) } } });
    if (error) console.error("Could not save the alert:", error.message);
  } catch (e) { console.error("Could not save the alert:", errText(e)); }
}

/** The planner's view of a client: first name only (no full name, phone or email go to the AI). */
function plannerProfile(c: PlannerCtx): Record<string, unknown> {
  const p = c.profile ?? {};
  return { ...p, name: c.first_name.replace(/\s*\(TEST\)/, ""), language: c.language, age: p.age ?? c.age, programme_months: c.programme_months ?? p.programme_months };
}

/** Drafts the first plan after enrolment. Saved as a draft for the clinician; on failure the staff page gets an alert.
 *  Demo mode: the database then sends it to the client as a labelled demo plan, if they agreed to the demo wording. */
export async function draftForSignup(signupId: string): Promise<{ ok: true; plan_id: string } | { ok: false; error: string }> {
  try {
    const c = await plannerContext(signupId, 14);
    if (!c) return { ok: false, error: "not_found" };
    if (c.draft_waiting) return { ok: false, error: "draft_waiting" };
    if (c.plan) return { ok: false, error: "has_plan" };
    if (!c.profile) return { ok: false, error: "no_intake" };
    const r = await draftPlan(plannerProfile(c));
    const { data, error } = await supabasePublic().rpc("planner_save_draft", { p_key: botKey(), p_signup_id: signupId,
      p: { plan: r.plan, safety_issues: r.findings, ai_model: r.ai_model } });
    if (error) throw new Error(error.message);
    if (!data) return { ok: false, error: "draft_waiting" };
    console.log(`Planner: draft saved for a new client (${r.findings.length} safety notes)`);
    await releaseDemo(signupId, data as string, r.findings);
    return { ok: true, plan_id: data as string };
  } catch (e) {
    console.error("Plan draft failed:", errText(e));
    await alertStaff(signupId, "The AI could not draft this client's first plan. Open the client and press \"Draft plan with AI\", or write it by hand.", errText(e));
    return { ok: false, error: "ai_failed" };
  }
}

/** Demo mode: sends a first draft to the client as a demo plan (the database decides: demo mode on, demo consent,
 *  first plan). A draft the safety checker blocked still goes, by the founder's choice, with an alert for the care team. */
async function releaseDemo(signupId: string, planId: string, findings: { level: string; message: string }[]): Promise<void> {
  try {
    const { data, error } = await supabasePublic().rpc("planner_release_demo", { p_key: botKey(), p_plan_id: planId });
    if (error) throw new Error(error.message);
    if (!data) return;
    console.log("Planner: first plan sent to the client as a demo plan");
    const blocks = findings.filter((f) => f.level === "block");
    if (blocks.length) await alertStaff(signupId, "Demo plan sent to the client although the safety checker blocked it. Please review this client's plan.", blocks.map((b) => b.message).join(" | "));
  } catch (e) {
    console.error("Demo release failed:", errText(e));
    await alertStaff(signupId, "The demo plan could not be sent: the draft is waiting for a clinician.", errText(e));
  }
}

const WINDOW: Record<ReviewTrigger, number> = { day7: 7, day15: 15, day30: 30, monthly: 30, low_adherence: 7, client: 14, staff: 14 };

/** A progress review: adherence, root causes of what is not working, and (if needed) an adjusted plan as a new DRAFT.
 *  Returns "skipped" when one is already running, a draft is waiting, or this milestone was already reviewed. */
export async function runReview(signupId: string, trigger: ReviewTrigger, note?: string | null, programmeDay?: number | null):
  Promise<{ status: "skipped" | "drafted" | "no_change" | "failed"; review_id?: string }> {
  const db = supabasePublic();
  const key = botKey();
  const { data: reviewId, error: startErr } = await db.rpc("review_start", { p_key: key, p_signup_id: signupId, p_trigger: trigger,
    p_note: note?.slice(0, 1000) ?? null, p_programme_day: programmeDay ?? null });
  if (startErr) throw new Error(startErr.message);
  if (!reviewId) {
    // A review is already running, a draft is waiting, or this one was done recently. A client's request still reaches a person.
    if (trigger === "client") await alertStaff(signupId, "The client asked for a plan change while a review was already in progress or done today. Please check in with them.", note ?? "");
    return { status: "skipped" };
  }
  const finish = async (p: Record<string, unknown>) => {
    const { error } = await db.rpc("review_finish", { p_key: key, p_review_id: reviewId, p });
    if (error) console.error("Could not save the review:", error.message);
  };

  try {
    const days = WINDOW[trigger];
    const c = await plannerContext(signupId, days);
    if (!c?.plan) { await finish({ status: "failed", error: "There is no approved plan to review yet." }); return { status: "failed", review_id: reviewId }; }
    const now = new Date();
    const a = adherence(c.checkins, days, now);
    const day = programmeDay ?? (c.programme_start ? daysSince(c.programme_start, now) + 1 : null);
    const r = await reviewPlan({
      today: istDate(now), trigger, client_note: note ?? null,
      programme: { months: c.programme_months, day },
      profile: plannerProfile(c), plan: { version: c.plan.version, plan: c.plan.plan },
      adherence: a, checkins: c.checkins, client_messages: c.client_messages, earlier_reviews: c.reviews,
    });

    let planId: string | null = null;
    if (r.revised) {
      const { data, error } = await db.rpc("planner_save_draft", { p_key: key, p_signup_id: signupId, p: {
        plan: r.revised, safety_issues: r.findings, ai_model: r.ai_model, review_id: reviewId,
        changes: { summary: r.review.recommended_change, list: r.review.changes_list, for_client: r.review.changes_for_client },
      } });
      if (error) throw new Error(error.message);
      planId = (data as string | null) ?? null;
    }
    const concerns = r.review.medical_concerns.filter((m) => m.trim());
    await finish({
      status: planId ? "drafted" : "no_change",
      window_start: new Date(now.getTime() - days * 86_400_000).toISOString(), window_end: now.toISOString(),
      adherence: a,
      summary: concerns.length ? `${r.review.summary}\n\nFor the clinician (medical): ${concerns.join(" ")}` : r.review.summary,
      working: r.review.working, blockers: r.review.blockers, recommended_change: r.review.recommended_change, ai_model: r.ai_model,
    });
    if (concerns.length) await alertStaff(signupId, "Progress review found something for the clinician to check.", concerns.join(" "));
    console.log(`Review (${trigger}): ${planId ? "adjusted plan drafted" : "no change"}`);
    return { status: planId ? "drafted" : "no_change", review_id: reviewId };
  } catch (e) {
    console.error("Review failed:", errText(e));
    await finish({ status: "failed", error: errText(e) });
    if (trigger === "client") await alertStaff(signupId, "The client asked for a plan change but the AI review failed. Please review the plan by hand.", note ?? "");
    return { status: "failed", review_id: reviewId };
  }
}

/** Saathi's first message today, if the client has an approved plan and has not had one yet. Stored in the chat. */
export async function ensureOpener(ctx: Ctx): Promise<boolean> {
  if (ctx.opener_today || !ctx.plan || ctx.status === "opted_out" || ctx.urgent_open) return false;
  let text: string;
  try {
    text = process.env.OPENAI_API_KEY ? await dailyOpener(toSaathiContext(ctx)) : "";
  } catch (e) {
    console.error("First message of the day failed, using the fixed one:", errText(e));
    text = "";
  }
  if (!text) text = openerFallback(ctx.language, firstName(ctx.name), ctx.programme_day ?? null, new Date(), todaysItems(toSaathiContext(ctx)));
  // The id makes it once a day even if two tabs open at the same moment.
  const { error } = await supabasePublic().rpc("saathi_record", { p_key: botKey(), p_signup_id: ctx.signup_id,
    p: { messages: [{ direction: "out", body: text, kind: "daily", wa_message_id: `daily-${ctx.signup_id}-${istDate(new Date())}` }] } });
  if (error) { console.error("Could not save the first message:", error.message); return false; }
  return true;
}


/** Saathi's welcome, once, when someone finishes joining: the founder's words with their first name, conditions
 *  and programme length, in their language. The id makes it once per client, however often they update the form.
 *  Never throws: joining must not fail because of the welcome. */
export async function sendWelcome(signupId: string, who: { language: string; name: string; conditions: readonly string[]; months: number | null }): Promise<boolean> {
  try {
    const body = welcomeText(who);
    const { error } = await supabasePublic().rpc("saathi_record", { p_key: botKey(), p_signup_id: signupId,
      p: { messages: [{ direction: "out", body, kind: "intro", wa_message_id: `intro-${signupId}` }] } });
    if (error) { console.error("Could not save the welcome:", error.message); return false; }
    return true;
  } catch (e) { console.error("Could not save the welcome:", errText(e)); return false; }
}

/** A client due a report tonight (public.report_due). */
export type ReportDue = {
  signup_id: string; name: string | null; language: string | null; plan: unknown; plan_approved_at: string | null;
  programme_day: number | null; ticks: Tick[] | null; notes: string[] | null; subs: { endpoint: string; p256dh: string; auth: string }[] | null;
};

/** The day's report in the chat: the steps done with a kind word, what went well, one step for tomorrow and a self-care idea.
 *  The AI writes only the kind words (checked); without it, or if they fail the checks, fixed words are used.
 *  The id makes it once a day. Returns false when it could not be saved. */
export async function writeDayReport(d: ReportDue, now: Date = new Date(), useAI = true): Promise<boolean> {
  const items = dayItems(d.plan, { programmeDay: d.programme_day, approvedAt: d.plan_approved_at, now });
  if (!items.length) return false;
  const input = { name: d.name ?? "", language: d.language, day: d.programme_day, items, ticks: d.ticks ?? [],
    notes: (d.notes ?? []).slice(-12), weekly_target: weeklyTarget(d.plan) };
  let words = fallbackWords(input);
  if (useAI && process.env.OPENAI_API_KEY) {
    try { words = await reportWords(input); }
    catch (e) { console.error("Report words failed, using the fixed ones:", errText(e)); }
  }
  const { error } = await supabasePublic().rpc("saathi_record", { p_key: botKey(), p_signup_id: d.signup_id,
    p: { messages: [{ direction: "out", body: reportText(input, words), kind: "report", wa_message_id: `report-${d.signup_id}-${istDate(now)}` }] } });
  if (error) { console.error("Could not save the report:", error.message); return false; }
  return true;
}
