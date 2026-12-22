"use server";
// Enrolment: the signed-in client sends their answers. The database checks who they are and saves the sign-up,
// the full intake and the link to their account in one step. Then the AI drafts their plan in the background.
// The draft waits for a clinician: nothing reaches the client until it is approved. In demo mode, for a client who
// agreed to the demo wording, the first draft goes to them at once, labelled as a demo plan (lib/agents.ts).
import { after } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { enrolSchema, enrolErrors, buildProfile, consentVersion, type EnrolField } from "@/lib/enrol-schema";
import { alertStaff, draftForSignup, sendWelcome } from "@/lib/agents";

export type EnrolResult =
  | { ok: true; signup_id: string; updated: boolean }
  | { ok: false; error: "signin" | "bad" | "consent" | "busy" | "phone_taken" | "already_active" | "generic"; fields?: EnrolField[] };

/** demoConsent: the consent step showed the demo wording, and the person agreed to it. */
export async function enrollAction(accessToken: string, raw: unknown, demoConsent = false): Promise<EnrolResult> {
  if (typeof accessToken !== "string" || accessToken.length < 20 || accessToken.length > 4000) return { ok: false, error: "signin" };
  const parsed = enrolSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "bad", fields: enrolErrors(parsed.error) };
  const v = parsed.data;

  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: u } = await db.auth.getUser(accessToken);
  if (!u.user) return { ok: false, error: "signin" };

  const { data, error } = await db.rpc("client_enroll", { p: {
    name: v.name, phone: v.phone, language: v.language, age: v.age, conditions: v.conditions,
    other_condition: v.other_condition || null, consent: true, consent_version: consentVersion(demoConsent === true),
    programme_months: v.programme_months, profile: buildProfile(v),
  } });
  if (error) { console.error("Enrolment failed:", error.message); return { ok: false, error: "generic" }; }
  const r = data as { signup_id?: string; updated?: boolean; error?: string };
  if (r.error || !r.signup_id) {
    const known = ["signin", "bad", "consent", "busy", "phone_taken", "already_active"] as const;
    return { ok: false, error: (known as readonly string[]).includes(r.error ?? "") ? (r.error as (typeof known)[number]) : "generic" };
  }

  const signupId = r.signup_id;
  if (process.env.SAATHI_BOT_KEY) {
    // Saathi's welcome, before the client reaches the app, so it is the first thing in their chat. Once per client.
    await sendWelcome(signupId, { language: v.language, name: v.name, conditions: v.conditions, months: Number(v.programme_months) || null });
    if (r.updated) {
      // Answers changed before a plan was approved: the care team checks any waiting draft still fits.
      after(() => alertStaff(signupId, "The client updated their intake answers. If a draft plan is waiting, check it still fits (or reject it and draft again)."));
    }
    if (process.env.OPENAI_API_KEY) after(() => draftForSignup(signupId).then(() => undefined));
    else after(() => alertStaff(signupId, "New client enrolled, but the AI key is not set on the server: draft the plan by hand."));
  } else {
    console.error("SAATHI_BOT_KEY is not set: no automatic draft for the new client.");
  }
  console.log(`Enrolment: ${r.updated ? "intake updated" : "new client"} (${v.programme_months} months)`);
  return { ok: true, signup_id: signupId, updated: !!r.updated };
}
