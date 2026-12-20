// COPY of ../lib/planner/review.ts. Do not edit here: edit the original and run npm run sync:planner.
// The review agent: looks at how the approved plan is really going (check-ins, the reasons the client gave,
// their own words), finds the root causes of what is not working and, if needed, drafts an adjusted plan.
// Like the planner, it only ever produces a DRAFT: a clinician approves every new version before the client sees it.
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";
import { PlanDraft } from "./schema";
import { HOW_TO_PLAN, SAFETY_RULES } from "./prompt";
import { checkDraft, type Finding } from "./checks";
import { BARRIERS, type Adherence, type CheckinLite } from "./adherence";

export const REVIEW_MODEL = process.env.OPENAI_MODEL || "gpt-6.2-sol";

export const PlanReview = z.object({
  summary: z.string().describe("For the clinician: 3 to 5 sentences on how the plan is going, with numbers from the adherence data"),
  working: z.array(z.string()).describe("What is going well, 1 to 4 short items"),
  blockers: z.array(z.object({
    category: z.enum(BARRIERS),
    what: z.string().describe("Which part of the plan was hard, e.g. '10-minute walk after lunch'"),
    root_cause: z.string().describe("WHY it was hard, from what the client said, e.g. 'the shop is busiest from 1 to 4 pm, so they cannot leave the counter'"),
    evidence: z.string().describe("A short quote or check-in that shows it"),
  })).describe("0 to 4 blockers, most important first"),
  medical_concerns: z.array(z.string()).describe("Anything that needs the clinician's medical judgement (symptoms, sugar readings, side effects, pain). Empty if none."),
  decision: z.enum(["revise", "keep"]).describe("revise = draft an adjusted plan; keep = the current plan still fits, there is not enough data yet, or the problem is medical and needs the clinician first"),
  recommended_change: z.string().describe("For the clinician: what to change and why, in 2 to 4 sentences. If keep, say why no change is needed."),
  changes_list: z.array(z.string()).describe("Each concrete change in the revised plan, e.g. 'Walk: 2 x 5 minutes in the market at 11:00 and 17:00 instead of 10 minutes after lunch'. Empty if keep."),
  changes_for_client: z.object({
    language: z.string().describe("ISO code of the client's language"),
    text: z.string().describe("In the client's language: 3 to 5 short, warm lines that start with what is going well, then say what changed and why. Shown to the client only after a clinician approves. Empty string if keep."),
  }),
  revised_plan: PlanDraft.nullable().describe("The full adjusted plan (every section, exactly 7 days) if decision is revise; null if keep"),
});
export type PlanReview = z.infer<typeof PlanReview>;

export const REVIEW_SYSTEM = `You are the plan-review assistant for Health Reset Path, a programme that supports adults in India with metabolic conditions (type 2 diabetes, obesity, thyroid disease, high blood pressure, high cholesterol, PCOS).

The client has been following a clinician-approved diet and activity plan, with daily check-ins by Saathi, an AI companion. Your job: look at how the plan is really going, find the ROOT CAUSES of what is not working, and, when needed, draft an adjusted plan. A registered doctor or dietitian reviews and approves every adjusted plan before the client sees it.

How to review
- Use the adherence numbers and the check-ins. Be concrete: "walked on 2 of 7 days", not "low adherence".
- Find root causes, not symptoms. "Did not walk" is a symptom; "the shop is busiest from 1 to 4 pm, so the after-lunch walk clashes with work" is a root cause. Use what the client actually said (barrier notes and messages). If you are guessing, say so.
- Keep what works. Change the fewest things that remove the biggest blockers. Make the hard parts smaller and easier (smaller steps, a different time, a familiar swap, a version the whole family can eat) so the client can succeed, then build up again. The client's own realistic goals come first, as in structured self-management programmes such as TRIMS: no lectures, small steps, their choice.
- decision = keep when adherence is good (about 70% or more) with no recurring blocker, or when there are fewer than 3 rated check-ins (say there is not enough data yet).
- If the main problem is medical (symptoms, sugar readings, side effects, pain, illness), decision = keep, list it in medical_concerns and ask the clinician to review. Do not work around a medical problem with food or activity changes.
- Never change medicines, doses or timings. Medicine problems go to medical_concerns only.

When you revise, revised_plan is a complete plan in the same shape as the current one and follows exactly the same rules:

${HOW_TO_PLAN}

${SAFETY_RULES}

Language
- changes_for_client.text and revised_plan.client_summary.text are in the client's own language (Hindi in Devanagari for "hi", Kannada script for "kn", simple English for "en"). Everything else is in simple English for the clinician and coordinator; food names may stay in their usual form (dal, sabzi, roti).`;

export type ReviewInput = {
  today: string;
  trigger: string;
  client_note?: string | null;
  programme: { months: number | null; day: number | null };
  profile: Record<string, unknown>;
  plan: { version: number; plan: unknown };
  adherence: Adherence;
  checkins: CheckinLite[];
  client_messages: string[];
  earlier_reviews?: unknown[];
};

const TRIGGER: Record<string, string> = {
  day7: "Day 7 milestone review", day15: "Day 15 milestone review", day30: "Day 30 milestone review", monthly: "Monthly review",
  low_adherence: "Saathi noticed the plan has been hard to follow this week", client: "The client asked for the plan to be adjusted", staff: "The care team asked for a review",
};

export function reviewUserMessage(i: ReviewInput): string {
  return `Today's date: ${i.today}
Programme: ${i.programme.months ?? "?"} months, day ${i.programme.day ?? "?"}.
Why this review: ${TRIGGER[i.trigger] ?? i.trigger}.${i.client_note ? `\nWhat the client said when asking: "${i.client_note}"` : ""}

Client profile (JSON):
${JSON.stringify(i.profile, null, 2)}

Current approved plan, version ${i.plan.version} (JSON):
${JSON.stringify(i.plan.plan)}

Adherence over the last ${i.adherence.window_days} days (yes = 1, partly = 0.5, no = 0) (JSON):
${JSON.stringify(i.adherence, null, 2)}

Check-ins, oldest first (JSON):
${JSON.stringify(i.checkins)}

What the client wrote to Saathi, oldest first (JSON):
${JSON.stringify(i.client_messages)}

Earlier reviews (JSON):
${JSON.stringify(i.earlier_reviews ?? [])}

Review the plan.`;
}

export type ReviewResult = {
  review: PlanReview;
  revised: PlanDraft | null; // null when the decision is to keep the plan
  findings: Finding[];
  ai_model: string;
  usage: { input_tokens: number; output_tokens: number };
};

export async function reviewPlan(input: ReviewInput, client = new OpenAI()): Promise<ReviewResult> {
  const stream = client.responses.stream({
    model: REVIEW_MODEL,
    reasoning: { effort: "medium" },
    instructions: REVIEW_SYSTEM,
    input: reviewUserMessage(input),
    text: { format: zodTextFormat(PlanReview, "plan_review") },
    store: false, // health data: ask OpenAI not to keep this response
  });
  const response = await stream.finalResponse();

  if (response.incomplete_details) throw new Error(`The review did not finish (${response.incomplete_details.reason}). Try again.`);
  const refusal = response.output.flatMap((o) => (o.type === "message" ? o.content : [])).find((c) => c.type === "refusal");
  if (refusal && refusal.type === "refusal") throw new Error(`The model declined to review this plan: ${refusal.refusal}`);

  const review = PlanReview.parse(response.output_parsed ?? JSON.parse(response.output_text));
  // A revision without a plan is treated as "keep"; a plan sent with "keep" is ignored.
  const revised = review.decision === "revise" && review.revised_plan ? review.revised_plan : null;
  return {
    review,
    revised,
    findings: revised ? checkDraft(revised, input.profile as { medications?: string[] }) : [],
    ai_model: response.model,
    usage: { input_tokens: response.usage?.input_tokens ?? 0, output_tokens: response.usage?.output_tokens ?? 0 },
  };
}
