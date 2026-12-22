"use server";
// Drafts a plan with the AI for one client. Only signed-in staff can use it:
// we pass the staff member's sign-in to the database, which checks it.
// The result is saved as a DRAFT. Only a clinician can approve it (the database enforces this).
import { createClient } from "@supabase/supabase-js";
import { draftPlan } from "@/lib/planner/draft";
import { runReview } from "@/lib/agents";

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

// Sends Saathi's "plan ready" welcome template on WhatsApp. Only for staff, only for a client
// with an APPROVED plan who has not stopped messages. Needs the template approved in Meta.
const WELCOME_TEMPLATE = process.env.WHATSAPP_WELCOME_TEMPLATE || "plan_ready_welcome";

export async function sendWelcomeAction(accessToken: string, signupId: string): Promise<{ ok: true; note: string } | { ok: false; error: string }> {
  if (!UUID.test(signupId) || typeof accessToken !== "string" || accessToken.length > 4000) return { ok: false, error: "Bad request." };
  const { sendTemplate, dryRun } = await import("@/lib/whatsapp");
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: who } = await db.rpc("whoami");
  if (!(who as unknown[] | null)?.length) return { ok: false, error: "Please sign in again." };

  const { data: s } = await db.from("signups").select("name, phone, language, status").eq("id", signupId).maybeSingle();
  if (!s) return { ok: false, error: "Client not found." };
  if (s.status === "opted_out") return { ok: false, error: "This client has stopped messages. Do not message them." };
  const { data: approved } = await db.from("plans").select("id, demo").eq("signup_id", signupId).eq("status", "approved")
    .order("version", { ascending: false }).limit(1);
  if (!approved?.length) return { ok: false, error: "No approved plan yet." };
  // The template says "Your clinician has approved your plan": not true for a demo plan.
  if ((approved[0] as { demo?: boolean }).demo) return { ok: false, error: "This client has a demo plan that no clinician has reviewed, and the WhatsApp template says a clinician approved it. Review and approve a new version first." };

  const first = String(s.name).replace(/\s*\(TEST\)/, "").trim().split(/\s+/)[0];
  if (dryRun()) {
    await db.from("signups").update({ welcome_status: "failed", welcome_error: "WhatsApp is not connected yet (no WhatsApp keys on the server). Nothing was sent." }).eq("id", signupId);
    return { ok: false, error: "WhatsApp is not connected yet, so nothing was sent." };
  }
  const sent = await sendTemplate(String(s.phone).replace(/^\+/, ""), WELCOME_TEMPLATE, s.language, [first]);
  if (!sent.ok) {
    await db.from("signups").update({ welcome_status: "failed", welcome_error: sent.error.slice(0, 500) }).eq("id", signupId);
    return { ok: false, error: `WhatsApp refused it: ${sent.error}` };
  }
  await db.from("signups").update({ welcome_status: "sent", welcome_sent_at: new Date().toISOString(), welcome_error: null }).eq("id", signupId);
  const key = process.env.SAATHI_BOT_KEY;
  if (key) await db.rpc("saathi_record", { p_key: key, p_signup_id: signupId, p: { messages: [{ direction: "out", body: `[Template ${WELCOME_TEMPLATE}, ${s.language}] ${first}`, kind: "template", wa_message_id: sent.id }] } });
  return { ok: true, note: "Welcome sent on WhatsApp." };
}

// Runs a progress review now (adherence, root causes, and an adjusted DRAFT if needed). Staff only.
// The review itself reads and writes through the bot-key functions; the staff sign-in only proves who is asking.
export async function runReviewAction(accessToken: string, signupId: string): Promise<{ ok: true; status: string } | { ok: false; error: string }> {
  if (!UUID.test(signupId) || typeof accessToken !== "string" || accessToken.length > 4000) return { ok: false, error: "Bad request." };
  if (!process.env.OPENAI_API_KEY) return { ok: false, error: "The AI key (OPENAI_API_KEY) is not set on the server yet." };
  if (!process.env.SAATHI_BOT_KEY) return { ok: false, error: "SAATHI_BOT_KEY is not set on the server." };
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: who, error: whoErr } = await db.rpc("whoami");
  if (whoErr || !(who as unknown[] | null)?.length) return { ok: false, error: "Please sign in again." };
  try {
    const r = await runReview(signupId, "staff");
    return r.status === "skipped"
      ? { ok: false, error: "Not started: a review is already running, or a draft is waiting for a clinician." }
      : { ok: true, status: r.status };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "The review failed." };
  }
}
