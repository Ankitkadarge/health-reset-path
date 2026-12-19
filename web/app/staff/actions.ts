"use server";
// Drafts a plan with the AI for one client. Only signed-in staff can use it:
// we pass the staff member's sign-in to the database, which checks it.
// The result is saved as a DRAFT. Only a clinician can approve it (the database enforces this).
import { createClient } from "@supabase/supabase-js";
import { draftPlan } from "@/lib/planner/draft";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export async function draftPlanAction(accessToken: string, signupId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!UUID.test(signupId) || typeof accessToken !== "string" || accessToken.length > 4000) return { ok: false, error: "Bad request." };
  if (!process.env.OPENAI_API_KEY) return { ok: false, error: "The AI key (OPENAI_API_KEY) is not set on the server yet." };

  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: who, error: whoErr } = await db.rpc("whoami");
  const me = (who as { id: string }[] | null)?.[0];
  if (whoErr || !me) return { ok: false, error: "Please sign in again." };

  const { data: intake } = await db.from("intakes").select("profile").eq("signup_id", signupId).maybeSingle();
  if (!intake) return { ok: false, error: "Save the intake first." };

  const { data: last } = await db.from("plans").select("version").eq("signup_id", signupId).order("version", { ascending: false }).limit(1);
  const version = ((last as { version: number }[] | null)?.[0]?.version ?? 0) + 1;

  let result;
  try {
    result = await draftPlan(intake.profile as Record<string, unknown>);
  } catch (e) {
    console.error("draft failed", e instanceof Error ? e.message : e);
    return { ok: false, error: e instanceof Error ? e.message : "The AI draft failed. Try again." };
  }

  const { error } = await db.from("plans").insert({
    signup_id: signupId,
    version,
    plan: result.plan,
    safety_issues: result.findings,
    ai_model: result.ai_model,
    drafted_by: me.id,
  });
  if (error) return { ok: false, error: error.message };

  await db.from("signups").update({ status: "plan_drafted" }).eq("id", signupId).in("status", ["new", "welcomed", "in_intake"]);
  return { ok: true };
}
