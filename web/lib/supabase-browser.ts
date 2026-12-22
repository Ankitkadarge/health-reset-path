"use client";
// Database connection for the staff pages, in the browser.
// Uses the PUBLIC key plus the staff member's own sign-in. The database rules
// decide what each person may see: non-staff see nothing.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { LIMIT, withTimeLimit } from "./time-limit";

let client: SupabaseClient | null = null;

export function supabaseBrowser(): SupabaseClient {
  if (!client) {
    client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "implicit", storageKey: "ryh-staff" } },
    );
  }
  return client;
}

// Separate sign-in for clients (/login and /app), so a staff sign-in and a
// client sign-in in the same browser never mix.
let clientArea: SupabaseClient | null = null;

export function supabaseClientArea(): SupabaseClient {
  if (!clientArea) {
    clientArea = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "implicit", storageKey: "ryh-client" } },
    );
  }
  return clientArea;
}

/** The client's sign-in token for a server action ("" when signed out). It usually comes at once. When the sign-in
 *  is being renewed, every caller waits for that one renewal, which can never finish if its answer was lost: then a
 *  TimedOut error after the time limit (lib/time-limit.ts), and the client app restarts the page. */
export function clientToken(): Promise<string> {
  const token = supabaseClientArea().auth.getSession().then(({ data }) => data.session?.access_token ?? "");
  return withTimeLimit(token, LIMIT.signin, "signin");
}
