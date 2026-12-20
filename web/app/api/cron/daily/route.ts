// The daily round, run by Vercel Cron once a day (07:00 India time, see vercel.json).
// For every client with an approved plan:
//   - a progress review on day 7, 15 and 30, then every 30 days (the review agent drafts, a clinician approves),
//   - a review when the last 5 days show the plan is not working (3 or more "no" check-ins),
//   - an alert for the care team after 2 days without a message from the client. Nothing is sent to the client.
// Vercel sends "Authorization: Bearer $CRON_SECRET". Without CRON_SECRET set, this address refuses every call.
import { alertStaff, runReview, type ReviewTrigger } from "@/lib/agents";
import { dueMilestone, lowAdherence } from "@/lib/planner/adherence";
import { supabasePublic } from "@/lib/supabase-server";

export const maxDuration = 300;

type Due = {
  signup_id: string; status: string; urgent_open: boolean; last_client_message_at: string | null;
  programme_day: number; rated_5d: number; no_5d: number; silence_alert_open: boolean;
};

const QUIET_MS = 2 * 86_400_000;
const STOP_STARTING_AFTER_MS = 200_000; // leave time for the last reviews to finish inside maxDuration
const AT_ONCE = 3;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("", { status: 401 });
  const key = process.env.SAATHI_BOT_KEY;
  if (!key) return Response.json({ ok: false, error: "SAATHI_BOT_KEY is not set" }, { status: 500 });

  const { data, error } = await supabasePublic().rpc("saathi_due_list", { p_key: key });
  if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
  const due = (data as Due[] | null) ?? [];
  const now = Date.now();
  const counts = { clients: due.length, quiet_alerts: 0, reviews: { drafted: 0, no_change: 0, skipped: 0, failed: 0 }, not_reached: 0 };

  // 1. Quiet clients: one alert for a person to follow up. Never more than one open at a time.
  for (const c of due) {
    if (c.urgent_open || c.silence_alert_open) continue;
    const quiet = c.last_client_message_at ? now - Date.parse(c.last_client_message_at) > QUIET_MS : c.programme_day >= 3;
    if (!quiet) continue;
    await alertStaff(c.signup_id, c.last_client_message_at
      ? "No check-in for 2 days. Please give them a friendly call or message."
      : "No check-in since the plan was approved. Please check they can open the app.");
    counts.quiet_alerts++;
  }

  // 2. Reviews. Coaching is paused while an urgent alert is open, so no review then either.
  const jobs: { id: string; trigger: ReviewTrigger; day: number }[] = [];
  if (process.env.OPENAI_API_KEY) {
    for (const c of due) {
      if (c.urgent_open) continue;
      const m = dueMilestone(c.programme_day);
      if (m) jobs.push({ id: c.signup_id, trigger: m.trigger, day: m.day });
      else if (lowAdherence({ rated: c.rated_5d, no: c.no_5d, pct: null })) jobs.push({ id: c.signup_id, trigger: "low_adherence", day: c.programme_day });
    }
  }
  let next = 0;
  const worker = async () => {
    while (next < jobs.length) {
      if (Date.now() - now > STOP_STARTING_AFTER_MS) { counts.not_reached = jobs.length - next; next = jobs.length; return; }
      const j = jobs[next++];
      try {
        const r = await runReview(j.id, j.trigger, null, j.day);
        counts.reviews[r.status]++;
      } catch (e) {
        console.error("Daily review failed:", e instanceof Error ? e.message : e);
        counts.reviews.failed++;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(AT_ONCE, jobs.length) }, worker));

  console.log("Daily round:", JSON.stringify(counts));
  return Response.json({ ok: true, ...counts });
}
