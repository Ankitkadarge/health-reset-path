// Checks for the sign-up form. Runs on the server (the source of truth)
// and in tests. Plain logic, no secrets.
import { z } from "zod";
import { CONDITIONS, LANGS } from "./i18n";

// Accepts "98765 43210", "098765-43210", "+91 98765 43210", "919876543210".
// Returns "+919876543210", or null if it is not an Indian mobile number.
export function normalisePhone(raw: string): string | null {
  let d = raw.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? `+91${d}` : null;
}

export const REPORT_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
};
export const MAX_REPORT_BYTES = 10 * 1024 * 1024;

export const signupSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    phone: z.string().transform((v, ctx) => {
      const p = normalisePhone(v);
      if (!p) {
        ctx.addIssue({ code: "custom", message: "phone" });
        return z.NEVER;
      }
      return p;
    }),
    language: z.enum(LANGS),
    age: z.coerce.number().int().min(18).max(100),
    conditions: z.array(z.enum(CONDITIONS)).min(1).max(CONDITIONS.length),
    other: z.string().trim().max(200).optional().default(""),
    consent: z.literal(true),
    reportType: z.enum(Object.keys(REPORT_TYPES) as [string, ...string[]]).nullable().optional(),
    reportSize: z.number().int().positive().max(MAX_REPORT_BYTES).nullable().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.conditions.includes("other") && !v.other) {
      ctx.addIssue({ code: "custom", path: ["other"], message: "other" });
    }
  });

export type SignupInput = z.input<typeof signupSchema>;
export type FieldKey = "name" | "phone" | "age" | "conditions" | "other" | "consent" | "file";

// Turn zod's issues into the list of form fields that need fixing.
export function fieldErrors(error: z.ZodError): FieldKey[] {
  const out = new Set<FieldKey>();
  for (const issue of error.issues) {
    const k = String(issue.path[0]);
    if (k === "reportType" || k === "reportSize") out.add("file");
    else if (["name", "phone", "age", "conditions", "other", "consent"].includes(k)) out.add(k as FieldKey);
  }
  return [...out];
}
