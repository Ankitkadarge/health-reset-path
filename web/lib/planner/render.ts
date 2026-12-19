// COPY of ../lib/planner/render.ts. Do not edit here: edit the original and run npm run sync:planner.
// Turns a draft into a page a clinician or the founder can read and judge.
import type { DraftResult } from "./draft";

const trim = (s: string) => s.trim().replace(/[.:\s]+$/, "");
const list = (items: string[]) => (items.length ? items.map((i) => `- ${i}`).join("\n") : "- (none)");

export function renderDraft(r: DraftResult, profile: { name?: string }): string {
  const p = r.plan;
  const blocks = r.findings.filter((f) => f.level === "block"), warns = r.findings.filter((f) => f.level === "warn");
  return `# DRAFT plan: ${profile.name ?? "client"}

**Status: DRAFT. Not approved. Do not send to the client.**
Drafted ${r.drafted_at} by ${r.ai_model}.

## Automatic safety checks
${r.findings.length ? [...blocks.map((f) => `- BLOCK: ${f.message}`), ...warns.map((f) => `- Check: ${f.message}`)].join("\n") : "- All checks passed."}

## For the clinician
**Risks spotted**
${list(p.for_clinician.risks_spotted)}

**Assumptions made**
${list(p.for_clinician.assumptions_made)}

**Questions to check**
${list(p.for_clinician.questions_to_check)}

**Guidance used**
${list(p.for_clinician.guidance_used)}

**Suggested tests (for discussion with the doctor)**
${list(p.for_clinician.suggested_tests)}

## Goals
- Weight: ${p.goals.weight}
${list(p.goals.other)}

## Diet plan
**Principles**
${list(p.diet_plan.principles)}

${p.diet_plan.days.map((d) => `### Day ${d.day}: ${d.theme}
${d.meals.map((m) => `- **${m.time} ${m.slot}:** ${m.items.map((i) => `${i.food} (${i.portion})`).join(", ")}${m.note ? `. _${m.note}_` : ""}`).join("\n")}`).join("\n\n")}

**Swaps**
${p.diet_plan.swaps.map((s) => `- ${trim(s.from)} → ${trim(s.to)}. _Why:_ ${s.why}`).join("\n")}

**Family kitchen:** ${p.diet_plan.family_tip}

## Activity plan
${p.activity_plan.weeks.map((w) => `- **${w.week}, ${w.daily_minutes} min a day:** ${trim(w.what)}. ${w.how}`).join("\n")}

**Safety notes**
${list(p.activity_plan.safety_notes)}

## Daily habits
${p.daily_habits.map((h) => `- **${h.habit}** (${h.when}): ${h.how}`).join("\n")}

## Medicine reminders (as prescribed; never changed)
${p.medication_reminders.map((m) => `- **${m.medicine}:** ${m.reminder}`).join("\n")}

## Weekly target Saathi tracks
${trim(p.weekly_target_for_saathi.target)}. ${p.weekly_target_for_saathi.how_saathi_checks}

## Message to the client after approval (${p.client_summary.language})
${p.client_summary.text}
`;
}
