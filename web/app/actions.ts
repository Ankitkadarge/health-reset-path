"use server";
// Server code the sign-up form calls. Anyone on the internet can call these,
// so every input is checked again here, whatever the browser already checked.
import { supabaseAdmin } from "@/lib/supabase-server";
import { CONSENT_VERSION } from "@/lib/i18n";
import { REPORT_TYPES, fieldErrors, signupSchema, type FieldKey } from "@/lib/signup-schema";

export type StartResult =
  | { ok: true; signupId?: string; upload?: { path: string; token: string } }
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
    const db = supabaseAdmin();
    const { data, error } = await db
      .from("signups")
      .insert({
        name: v.name,
        phone: v.phone,
        language: v.language,
        age: v.age,
        conditions: v.conditions,
        other_condition: v.conditions.includes("other") ? v.other : null,
        consent: true,
        consent_text_version: `${CONSENT_VERSION}-${v.language}`,
      })
      .select("id")
      .single();

    if (error) {
      // Number already signed up: show the same thank-you, so the page never
      // reveals whether someone's number is registered with us.
      if (error.code === "23505") return { ok: true };
      console.error("signup insert failed", error.code, error.message);
      return { ok: false, server: true };
    }

    // If they chose a report, give the browser a one-time link to upload it
    // straight into the private 'reports' folder.
    if (v.reportType) {
      const path = `${data.id}/report.${REPORT_TYPES[v.reportType]}`;
      const { data: signed, error: upErr } = await db.storage.from("reports").createSignedUploadUrl(path);
      if (upErr || !signed) {
        console.error("signed upload url failed", upErr?.message);
        return { ok: true, signupId: data.id };
      }
      return { ok: true, signupId: data.id, upload: { path: signed.path, token: signed.token } };
    }
    return { ok: true, signupId: data.id };
  } catch (e) {
    console.error("signup failed", e instanceof Error ? e.message : e);
    return { ok: false, server: true };
  }
}

// After the browser uploads the report, record where it is.
// Only accepts the exact path we handed out, and only if the file really exists.
export async function confirmReport(signupId: string, path: string): Promise<{ ok: boolean }> {
  if (!UUID.test(signupId)) return { ok: false };
  const m = path.match(/^([0-9a-f-]{36})\/report\.(pdf|jpg|png|webp|heic)$/);
  if (!m || m[1] !== signupId) return { ok: false };

  try {
    const db = supabaseAdmin();
    const { data: files, error: listErr } = await db.storage.from("reports").list(signupId);
    if (listErr || !files?.some((f) => `${signupId}/${f.name}` === path)) return { ok: false };

    const { error } = await db
      .from("signups")
      .update({ report_path: path })
      .eq("id", signupId)
      .is("report_path", null);
    return { ok: !error };
  } catch {
    return { ok: false };
  }
}
