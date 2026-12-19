"use client";
// Database connection for the staff pages, in the browser.
// Uses the PUBLIC key plus the staff member's own sign-in. The database rules
// decide what each person may see: non-staff see nothing.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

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
