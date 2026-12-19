// COPY of ../lib/planner/draft.ts. Do not edit here: edit the original and run npm run sync:planner.
// Asks the AI for a plan draft. The result is always a DRAFT: nothing here sends anything to a client.
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { PlanDraft } from "./schema";
import { PLANNER_SYSTEM, plannerUserMessage } from "./prompt";
import { checkDraft, type Finding } from "./checks";

// Change the model by setting OPENAI_MODEL in .env.local
export const PLANNER_MODEL = process.env.OPENAI_MODEL || "gpt-6.2-sol";

export type DraftResult = {
  status: "draft";
  plan: PlanDraft;
  findings: Finding[];
  ai_model: string;
  drafted_at: string;
  usage: { input_tokens: number; output_tokens: number };
};

export async function draftPlan(profile: Record<string, unknown>, client = new OpenAI()): Promise<DraftResult> {
  const today = new Date().toISOString().slice(0, 10);
  const stream = client.responses.stream({
    model: PLANNER_MODEL,
    reasoning: { effort: "high" },
    instructions: PLANNER_SYSTEM,
    input: plannerUserMessage(profile, today),
    text: { format: zodTextFormat(PlanDraft, "plan_draft") },
    store: false, // health data: ask OpenAI not to keep this response
  });
  const response = await stream.finalResponse();

  if (response.incomplete_details) throw new Error(`The draft did not finish (${response.incomplete_details.reason}). Try again.`);
  const refusal = response.output.flatMap((o) => (o.type === "message" ? o.content : [])).find((c) => c.type === "refusal");
  if (refusal && refusal.type === "refusal") throw new Error(`The model declined to draft this plan: ${refusal.refusal}`);

  // Check the shape ourselves as well, so a bad draft can never be saved.
  const plan = PlanDraft.parse(response.output_parsed ?? JSON.parse(response.output_text));

  return {
    status: "draft",
    plan,
    findings: checkDraft(plan, profile as { medications?: string[] }),
    ai_model: response.model,
    drafted_at: new Date().toISOString(),
    usage: { input_tokens: response.usage?.input_tokens ?? 0, output_tokens: response.usage?.output_tokens ?? 0 },
  };
}
