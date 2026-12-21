"use server";
// The client's side of the app: chat with Saathi, one-tap check-ins, ticking off today's list, Saathi's first
// message of the day, and "my plan isn't working". The client proves who they are with their own sign-in; the database tells us their sign-up.
// Every message goes through the same safety checks (red flags first) and is visible to the care team.
import { after } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { supabasePublic } from "@/lib/supabase-server";
import { saathiTurn, type Ctx } from "@/lib/saathi-inbox";
import { ensureOpener, runReview } from "@/lib/agents";
import { adherence, lowAdherence, dueMilestone, BARRIERS } from "@/lib/planner/adherence";
import { APP } from "@/lib/app-i18n";
import { istDate } from "@/lib/planner/day";
import { todaysItems } from "@/lib/saathi/saathi";
import { ITEM_KEY, validKeys, walkMinutes, type TickStatus } from "@/lib/saathi/checklist";

type Result = { ok: true; reply: string; kind: string; review_requested?: boolean } | { ok: false; error: "signin" | "not_linked" | "too_many" | "bad" | "paused" | "no_plan" | "busy" };
const MAX_PER_HOUR = 30;

async function myContext(accessToken: string): Promise<(Ctx & { sent_last_hour: number }) | Result> {
  if (typeof accessToken !== "string" || accessToken.length < 20 || accessToken.length > 4000) return { ok: false, error: "signin" };
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: u } = await db.auth.getUser(accessToken);
  if (!u.user) return { ok: false, error: "signin" };
  const { data: profile } = await db.from("profiles").select("signup_id").eq("id", u.user.id).maybeSingle();
  if (!profile?.signup_id) return { ok: false, error: "not_linked" };
  const key = process.env.SAATHI_BOT_KEY;
  if (!key) throw new Error("SAATHI_BOT_KEY is not set");
  const { data, error } = await supabasePublic().rpc("saathi_context_for", { p_key: key, p_signup_id: profile.signup_id });
  if (error || !data) return { ok: false, error: "not_linked" };
  return data as Ctx & { sent_last_hour: number };
}

export async function chatAction(accessToken: string, text: string, image?: { mime: string; base64: string }): Promise<Result> {
  if (typeof text !== "string" || text.length > 2000) return { ok: false, error: "bad" };
  if (image && (!/^image\/(jpeg|png|webp)$/.test(image.mime) || typeof image.base64 !== "string" || image.base64.length > 1_500_000)) return { ok: false, error: "bad" };
  if (!text.trim() && !image) return { ok: false, error: "bad" };
  const ctx = await myContext(accessToken);
  if ("ok" in ctx) { console.warn("chat refused:", ctx.ok ? "" : ctx.error); return ctx; }
  if (ctx.sent_last_hour >= MAX_PER_HOUR) { console.warn("chat refused: too_many"); return { ok: false, error: "too_many" }; }
  const out = await saathiTurn(ctx, { text, image: image ?? null, kind: image ? "image" : "web" });
  // The client asked for (or agreed to) a plan change: the review agent drafts one for the clinician, after the reply.
  const note = out.request_review?.note;
  if (note !== undefined) after(() => runReview(ctx.signup_id, "client", note, ctx.programme_day ?? null).then(() => undefined));
  return { ok: true, reply: out.reply, kind: out.kind, ...(note !== undefined && { review_requested: true }) };
}

// One-tap check-ins. Fixed replies, no AI. A missed medicine never gets dose advice: ask the doctor, and the team is told.
type Quick = "sleep_good" | "sleep_bad" | "meds_taken" | "meds_missed" | "walk";
const Q: Record<Quick, Record<"hi" | "en" | "kn", [string, string]>> = {
  sleep_good: {
    en: ["😴 I slept well", "Good to hear! A rested body handles sugar better. Have a good day."],
    hi: ["😴 नींद अच्छी रही", "बहुत अच्छा! अच्छी नींद से दिन भी अच्छा जाता है।"],
    kn: ["😴 ನಿದ್ದೆ ಚೆನ್ನಾಗಿತ್ತು", "ತುಂಬಾ ಒಳ್ಳೆಯದು! ಒಳ್ಳೆಯ ನಿದ್ದೆಯಿಂದ ದಿನವೂ ಚೆನ್ನಾಗಿರುತ್ತದೆ."],
  },
  sleep_bad: {
    en: ["😕 I did not sleep well", "Thank you for telling me. Tonight, try to go to bed at your usual time and keep the phone away."],
    hi: ["😕 नींद ठीक नहीं रही", "बताने के लिए धन्यवाद। आज रात अपने रोज़ के समय पर सोने की कोशिश करें और फ़ोन दूर रखें।"],
    kn: ["😕 ನಿದ್ದೆ ಸರಿಯಾಗಿ ಆಗಲಿಲ್ಲ", "ತಿಳಿಸಿದ್ದಕ್ಕೆ ಧನ್ಯವಾದ. ಇಂದು ರಾತ್ರಿ ನಿಮ್ಮ ಎಂದಿನ ಸಮಯಕ್ಕೆ ಮಲಗಲು ಪ್ರಯತ್ನಿಸಿ, ಫೋನ್ ದೂರ ಇಡಿ."],
  },
  meds_taken: {
    en: ["💊 I took my medicines as prescribed", "Well done for taking your medicines as your doctor prescribed."],
    hi: ["💊 दवाइयाँ डॉक्टर के बताए अनुसार ले लीं", "शाबाश! डॉक्टर के बताए अनुसार दवाई लेना बहुत ज़रूरी है।"],
    kn: ["💊 ವೈದ್ಯರು ಹೇಳಿದಂತೆ ಔಷಧಿ ತೆಗೆದುಕೊಂಡೆ", "ಶಭಾಷ್! ವೈದ್ಯರು ಹೇಳಿದಂತೆ ಔಷಧಿ ತೆಗೆದುಕೊಳ್ಳುವುದು ತುಂಬಾ ಮುಖ್ಯ."],
  },
  meds_missed: {
    en: ["💊 I missed a medicine", "Thank you for telling me. Please do not take extra or change anything on your own: ask your doctor what to do. I have told our team."],
    hi: ["💊 एक दवाई छूट गई", "बताने के लिए धन्यवाद। अपने आप ज़्यादा दवाई न लें और कुछ न बदलें: डॉक्टर से पूछें कि क्या करना है। मैंने हमारी टीम को बता दिया है।"],
    kn: ["💊 ಒಂದು ಔಷಧಿ ತಪ್ಪಿಹೋಯಿತು", "ತಿಳಿಸಿದ್ದಕ್ಕೆ ಧನ್ಯವಾದ. ನೀವಾಗಿಯೇ ಹೆಚ್ಚು ಔಷಧಿ ತೆಗೆದುಕೊಳ್ಳಬೇಡಿ, ಏನನ್ನೂ ಬದಲಾಯಿಸಬೇಡಿ: ವೈದ್ಯರನ್ನು ಕೇಳಿ. ನಮ್ಮ ತಂಡಕ್ಕೆ ತಿಳಿಸಿದ್ದೇನೆ."],
  },
  walk: {
    en: ["🚶 I walked {n} minutes today", "{n} minutes logged. Every step counts!"],
    hi: ["🚶 आज {n} मिनट टहला", "{n} मिनट दर्ज कर लिए। हर कदम मायने रखता है!"],
    kn: ["🚶 ಇಂದು {n} ನಿಮಿಷ ನಡೆದೆ", "{n} ನಿಮಿಷ ದಾಖಲಿಸಿದ್ದೇನೆ. ಪ್ರತಿ ಹೆಜ್ಜೆಯೂ ಮುಖ್ಯ!"],
  },
};

export async function quickAction(accessToken: string, kind: Quick, uiLang: string, minutes?: number): Promise<Result> {
  if (!(kind in Q)) return { ok: false, error: "bad" };
  const n = Math.round(Number(minutes));
  if (kind === "walk" && !(n >= 0 && n <= 300)) return { ok: false, error: "bad" };
  const ctx = await myContext(accessToken);
  if ("ok" in ctx) return ctx;
  if (ctx.status === "opted_out") return { ok: false, error: "paused" };
  if (ctx.sent_last_hour >= MAX_PER_HOUR) return { ok: false, error: "too_many" };
  const lang = (["hi", "en", "kn"].includes(uiLang) ? uiLang : "en") as "hi" | "en" | "kn";
  const [said, reply] = Q[kind][lang].map((s) => s.replaceAll("{n}", String(n)));

  // Walking compared with this week's daily minutes in the plan's build-up. Today's one-tap walks add up,
  // so two 10-minute walks complete a 20-minute step.
  const goal = walkMinutes(ctx.plan, ctx.programme_day ?? null);
  const today = istDate(new Date());
  const walkedBefore = kind !== "walk" ? 0 : (ctx.checkins ?? [])
    .filter((c) => c.type === "movement" && istDate(new Date(c.at)) === today)
    .reduce((sum, c) => sum + (Number(/^Walked (\d+) min/.exec(c.notes ?? "")?.[1]) || 0), 0);
  const walked = walkedBefore + n;
  const checkin =
    kind === "sleep_good" ? { type: "sleep", on_plan: "yes", notes: "Slept well (one-tap)" } :
    kind === "sleep_bad" ? { type: "sleep", on_plan: "partly", notes: "Did not sleep well (one-tap)" } :
    kind === "meds_taken" ? { type: "medication", on_plan: "yes", notes: "Took medicines as prescribed (one-tap)" } :
    kind === "meds_missed" ? { type: "medication", on_plan: "no", notes: "Missed a medicine (one-tap)" } :
    { type: "movement", on_plan: goal == null ? "n/a" : walked >= goal ? "yes" : walked > 0 ? "partly" : "no",
      notes: `Walked ${n} min${walkedBefore ? ` (${walked} today)` : ""}${goal != null ? ` (plan: ${goal})` : ""} (one-tap)` };

  // The same step of today's list, ticked off. Telling Saathi how you slept is the step, good night or not.
  const tick: [string, TickStatus] | null =
    kind === "sleep_good" || kind === "sleep_bad" ? ["sleep", "done"] :
    kind === "meds_taken" ? ["meds", "done"] :
    kind === "meds_missed" ? ["meds", "missed"] :
    walked <= 0 ? null : ["walk", goal == null || walked >= goal ? "done" : "partly"];
  const onList = tick && validKeys([tick[0]], todaysItems({ plan: ctx.plan, programme: { months: null, day: ctx.programme_day ?? null, plan_approved_at: ctx.plan_approved_at ?? null } })).length;

  const { error } = await supabasePublic().rpc("saathi_record", {
    p_key: process.env.SAATHI_BOT_KEY!,
    p_signup_id: ctx.signup_id,
    p: {
      messages: [{ direction: "in", body: said, kind: "quick" }, { direction: "out", body: reply, kind: "quick" }],
      client_spoke: true,
      checkin: { ...checkin, raw_message: said, had_photo: false },
      ...(tick && onList && { ticks: [{ item: tick[0], status: tick[1], source: "quick" }] }),
      ...(kind === "meds_missed" && { alert: { severity: "review", reason: "Client says they missed a medicine. Please check in with them.", message_excerpt: said } }),
      ...(ctx.status === "plan_approved" && { status: "active" }),
    },
  });
  if (error) return { ok: false, error: "bad" };
  return { ok: true, reply, kind: "quick" };
}

// Ticking off a meal or a habit on today's list in the Today tab (sleep, medicines and the walk have their own buttons).
// Only steps on today's list are accepted. No message in the chat; the day's report picks it up.
export async function tickAction(accessToken: string, item: string, done: boolean): Promise<{ ok: true } | { ok: false; error: "signin" | "not_linked" | "bad" | "paused" | "no_plan" }> {
  if (typeof item !== "string" || !ITEM_KEY.test(item) || !/^(meal|habit):/.test(item) || typeof done !== "boolean") return { ok: false, error: "bad" };
  const ctx = await myContext(accessToken);
  if ("ok" in ctx) return { ok: false, error: ctx.ok ? "bad" : ctx.error === "signin" ? "signin" : "not_linked" };
  if (ctx.status === "opted_out") return { ok: false, error: "paused" };
  if (!ctx.plan) return { ok: false, error: "no_plan" };
  const items = todaysItems({ plan: ctx.plan, programme: { months: null, day: ctx.programme_day ?? null, plan_approved_at: ctx.plan_approved_at ?? null } });
  if (!validKeys([item], items).length) return { ok: false, error: "bad" };
  const { error } = await supabasePublic().rpc("saathi_record", {
    p_key: process.env.SAATHI_BOT_KEY!,
    p_signup_id: ctx.signup_id,
    p: {
      ...(done ? { ticks: [{ item, status: "done", source: "app" }] } : { untick: [item] }),
      client_spoke: true,
      ...(ctx.status === "plan_approved" && { status: "active" }),
    },
  });
  return error ? { ok: false, error: "bad" } : { ok: true };
}

// When the client opens the app: Saathi's first message of the day (once a day), and the daily checks
// that start a progress review (day 7, 15, 30, then monthly, or when the plan has been hard to follow).
// The daily scheduled job does the same for clients who do not open the app.
export async function openerAction(accessToken: string): Promise<{ ok: boolean; added: boolean }> {
  const ctx = await myContext(accessToken);
  if ("ok" in ctx) return { ok: false, added: false };
  const added = await ensureOpener(ctx).catch((e) => { console.error("opener failed:", e); return false; });
  if (ctx.plan && ctx.status !== "opted_out" && !ctx.urgent_open && process.env.OPENAI_API_KEY) {
    const day = ctx.programme_day ?? null;
    const milestone = dueMilestone(day);
    const recent = (ctx.checkins ?? []).filter((c) => Date.now() - Date.parse(c.at) < 5 * 86_400_000);
    const a = adherence(recent, 5);
    const no = Object.values(a.by_area).reduce((n, x) => n + x.no, 0);
    const trigger = milestone?.trigger ?? (lowAdherence({ rated: a.rated, no, pct: a.overall_pct }) ? "low_adherence" : null);
    const reviewDay = milestone?.day ?? day;
    if (trigger) after(() => runReview(ctx.signup_id, trigger, null, reviewDay).then(() => undefined));
  }
  return { ok: true, added };
}

// "My plan isn't working": the reasons go to the care team and the review agent drafts an adjusted plan.
// Nothing changes for the client until a clinician approves the new version.
export async function requestReviewAction(accessToken: string, reasons: string[], note: string, uiLang: string): Promise<Result> {
  if (!Array.isArray(reasons) || reasons.length > BARRIERS.length || reasons.some((r) => !(BARRIERS as readonly string[]).includes(r))) return { ok: false, error: "bad" };
  if (typeof note !== "string" || note.length > 500 || (!reasons.length && !note.trim())) return { ok: false, error: "bad" };
  const ctx = await myContext(accessToken);
  if ("ok" in ctx) return ctx;
  if (ctx.status === "opted_out") return { ok: false, error: "paused" };
  if (!ctx.plan) return { ok: false, error: "no_plan" };
  if (ctx.sent_last_hour >= MAX_PER_HOUR) return { ok: false, error: "too_many" };
  const recentReview = ctx.review && ["drafting", "drafted"].includes(ctx.review.status);
  const lang = (["hi", "en", "kn"].includes(uiLang) ? uiLang : "en") as "hi" | "en" | "kn";
  const t = APP[lang];
  const said = [t.chips.notWorking, reasons.map((r) => t.reasons[r as keyof typeof t.reasons]).join(", "), note.trim()].filter(Boolean).join(": ").slice(0, 1000);
  const reply = recentReview ? t.notWorkingBusy : t.notWorkingDone;
  const { error } = await supabasePublic().rpc("saathi_record", {
    p_key: process.env.SAATHI_BOT_KEY!,
    p_signup_id: ctx.signup_id,
    p: {
      messages: [{ direction: "in", body: said, kind: "plan_change_request" }, { direction: "out", body: reply, kind: "plan_change_request" }],
      client_spoke: true,
      checkin: { type: "free_text", on_plan: "n/a", had_photo: false, raw_message: said, notes: "Client asked for a plan change",
        barrier: reasons[0] ?? "other", barrier_detail: [...reasons.slice(1), note.trim()].filter(Boolean).join("; ").slice(0, 500) },
      alert: { severity: "review", reason: "Client asked for a plan change (\"plan isn't working\").", message_excerpt: said.slice(0, 500) },
      ...(ctx.status === "plan_approved" && { status: "active" }),
    },
  });
  if (error) return { ok: false, error: "bad" };
  if (!recentReview) {
    const why = [reasons.join(", "), note.trim()].filter(Boolean).join(" | ");
    after(() => runReview(ctx.signup_id, "client", why, ctx.programme_day ?? null).then(() => undefined));
  }
  return recentReview ? { ok: false, error: "busy" } : { ok: true, reply, kind: "plan_change_request", review_requested: true };
}
