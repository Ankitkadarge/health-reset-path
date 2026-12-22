// Shapes of the staff data, as stored in the database.
import type { PlanDraft } from "@/lib/planner/schema";
import type { Finding } from "@/lib/planner/checks";

export type Me = { id: string; name: string; role: "admin" | "coordinator" | "clinician"; registration_no: string | null };

export const STATUSES = ["new", "welcomed", "in_intake", "plan_drafted", "plan_approved", "active", "declined", "opted_out"] as const;
export const STATUS_LABEL: Record<(typeof STATUSES)[number], string> = {
  new: "New",
  welcomed: "Welcomed",
  in_intake: "In intake",
  plan_drafted: "Plan drafted",
  plan_approved: "Plan approved",
  active: "Active",
  declined: "Declined",
  opted_out: "Opted out",
};

export type Signup = {
  id: string;
  created_at: string;
  name: string;
  phone: string;
  language: "hi" | "en" | "kn";
  age: number;
  conditions: string[];
  other_condition: string | null;
  report_path: string | null;
  status: (typeof STATUSES)[number];
  welcome_status: string;
  welcome_sent_at: string | null;
  welcome_error: string | null;
  urgent_open: boolean;
  last_client_message_at: string | null;
  consent_at: string;
  consent_text_version: string;
  deletion_requested_at: string | null;
};

export type Plan = {
  id: string;
  signup_id: string;
  version: number;
  status: "draft" | "approved" | "rejected";
  plan: PlanDraft;
  safety_issues: Finding[];
  ai_model: string | null;
  drafted_at: string;
  approver_name: string | null;
  approver_reg_no: string | null;
  approved_at: string | null;
  demo?: boolean; // demo mode: sent to the client before a clinician reviewed it; no approver
  clinician_notes: string | null;
  review_id?: string | null;
  changes?: { summary?: string; list?: string[]; for_client?: { language?: string; text?: string } } | null;
};

export type Review = {
  id: string;
  signup_id: string;
  created_at: string;
  trigger: "day7" | "day15" | "day30" | "monthly" | "low_adherence" | "client" | "staff";
  programme_day: number | null;
  client_note: string | null;
  status: "drafting" | "drafted" | "no_change" | "failed" | "approved" | "rejected";
  adherence: { overall_pct: number | null; rated: number; days_with_checkin: number; window_days: number;
    by_area: Record<string, { yes: number; partly: number; no: number; pct: number | null }> } | null;
  summary: string | null;
  working: string[] | null;
  blockers: { category: string; what: string; root_cause: string; evidence: string }[] | null;
  recommended_change: string | null;
  plan_id: string | null;
  ai_model: string | null;
  error: string | null;
  finished_at: string | null;
};

export const TRIGGER_LABEL: Record<Review["trigger"], string> = {
  day7: "Day 7 milestone", day15: "Day 15 milestone", day30: "Day 30 milestone", monthly: "Monthly review",
  low_adherence: "Low adherence (automatic)", client: "Client asked for a change", staff: "Started by staff",
};
export const REVIEW_STATUS_LABEL: Record<Review["status"], string> = {
  drafting: "AI is reviewing…", drafted: "Adjusted plan drafted: waiting for a clinician", no_change: "No change recommended",
  failed: "Review failed: check by hand", approved: "Adjusted plan approved", rejected: "Adjusted plan rejected",
};

export const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });

/** A send failed because this page is an older version of the app, and the page could not reload itself without
 *  losing something not saved yet (lib/app-update.ts, reloadIfSafe). */
export const RELOAD_BY_HAND =
  "The app was updated while this page was open, so this did not run. Save any changes on this page, then reload it and try again.";
