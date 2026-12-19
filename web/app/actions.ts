"use server";
// Server code the sign-up form calls. Anyone on the internet can call these,
// so every input is checked again here, and again by the database.
import { supabasePublic } from "@/lib/supabase-server";
import { CONSENT_VERSION } from "@/lib/i18n";
import { REPORT_TYPES, fieldErrors, signupSchema, type FieldKey } from "@/lib/signup-schema";

export type StartResult =
  | { ok: true; signupId?: string; uploadPath?: string }
  | { ok: false; fields: FieldKey[] }
  | { ok: false; server: true };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export async function startSignup(input: unknown, honeypot: string): Promise<StartResult> {
  // Bots fill in the hidden field; pretend it worked and save nothing.
  if (honeypot) return { ok: true };

  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fields: fieldErrors(parsed.error) };
  const v = parsed.data;

  try {
    const { data: id, error } = await supabasePublic().rpc("submit_signup", {
      p_name: v.name,
      p_phone: v.phone,
      p_language: v.language,
      p_age: v.age,
      p_conditions: v.conditions,
      p_other_condition: v.conditions.includes("other") ? v.other : null,
      p_consent_version: `${CONSENT_VERSION}-${v.language}`,
    });
    if (error) {
      console.error("signup failed", error.code, error.message);
      return { ok: false, server: true };
    }
    // null means the number is already signed up: show the same thank-you,
    // so the page never reveals whether someone's number is registered with us.
    if (!id) return { ok: true };

    // The browser may now upload one report into this sign-up's own folder
    // (the database allows it for 15 minutes only).
    if (v.reportType) {
      return { ok: true, signupId: id as string, uploadPath: `${id}/report.${REPORT_TYPES[v.reportType]}` };
    }
    return { ok: true, signupId: id as string };
  } catch (e) {
    console.error("signup failed", e instanceof Error ? e.message : e);
    return { ok: false, server: true };
  }
}

// After the browser uploads the report, record where it is.
// The database checks the path and that the file really exists.
export async function confirmReport(signupId: string, path: string): Promise<{ ok: boolean }> {
  if (!UUID.test(signupId)) return { ok: false };
  try {
    const { data, error } = await supabasePublic().rpc("attach_report", { p_id: signupId, p_path: path });
    return { ok: !error && data === true };
  } catch {
    return { ok: false };
  }
}
