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
  clinician_notes: string | null;
};

export const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
