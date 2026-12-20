"use server";
// The client's chat with Saathi on /app, and the one-tap check-ins on the Today card.
// The client proves who they are with their own sign-in; the database tells us their sign-up.
// Saathi then works exactly as on WhatsApp: same safety checks, same saving, same staff alerts.
import { createClient } from "@supabase/supabase-js";
import { supabasePublic } from "@/lib/supabase-server";
import { saathiTurn, type Ctx } from "@/lib/saathi-inbox";

type Result = { ok: true; reply: string; kind: string } | { ok: false; error: "signin" | "not_linked" | "too_many" | "bad" | "paused" };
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
  return { ok: true, ...out };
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

  // Walking compared with the plan's daily minutes for the first weeks, when the plan has them.
  const plan = ctx.plan as { activity_plan?: { weeks?: { daily_minutes?: number }[] } } | null;
  const goal = plan?.activity_plan?.weeks?.[0]?.daily_minutes ?? null;
  const checkin =
    kind === "sleep_good" ? { type: "sleep", on_plan: "yes", notes: "Slept well (one-tap)" } :
    kind === "sleep_bad" ? { type: "sleep", on_plan: "partly", notes: "Did not sleep well (one-tap)" } :
    kind === "meds_taken" ? { type: "medication", on_plan: "yes", notes: "Took medicines as prescribed (one-tap)" } :
    kind === "meds_missed" ? { type: "medication", on_plan: "no", notes: "Missed a medicine (one-tap)" } :
    { type: "movement", on_plan: goal == null ? "n/a" : n >= goal ? "yes" : n > 0 ? "partly" : "no", notes: `Walked ${n} min${goal != null ? ` (plan: ${goal})` : ""} (one-tap)` };

  const { error } = await supabasePublic().rpc("saathi_record", {
    p_key: process.env.SAATHI_BOT_KEY!,
    p_signup_id: ctx.signup_id,
    p: {
      messages: [{ direction: "in", body: said, kind: "quick" }, { direction: "out", body: reply, kind: "quick" }],
      client_spoke: true,
      checkin: { ...checkin, raw_message: said, had_photo: false },
      ...(kind === "meds_missed" && { alert: { severity: "review", reason: "Client says they missed a medicine. Please check in with them.", message_excerpt: said } }),
      ...(ctx.status === "plan_approved" && { status: "active" }),
    },
  });
  if (error) return { ok: false, error: "bad" };
  return { ok: true, reply, kind: "quick" };
}
