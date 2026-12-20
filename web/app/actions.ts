"use server";
// Server code the enrolment page calls after uploading a report. Anyone on the internet can call this,
// so the input is checked again here, and again by the database.
import { supabasePublic } from "@/lib/supabase-server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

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
