// The day's report, run by Vercel Cron once a day, between 20:30 and 21:30 India time (see vercel.json).
// For each client who ticked off at least one step of today's list (public.report_due), Saathi writes a short
// report in the chat: the steps done with a kind word, what went well, one step for tomorrow and a self-care idea
// (lib/agents.ts writeDayReport). Then, if they turned reminders on, a phone note says the report is ready.
// Nobody gets a report of an empty day, and none after STOP, a deletion request or while an urgent alert is open
// (the database leaves those out). The report and the note each go out once a day at most, even if this runs twice.
// Vercel sends "Authorization: Bearer $CRON_SECRET". Without CRON_SECRET set, this address refuses every call.
import { writeDayReport, type ReportDue } from "@/lib/agents";
import { reminderPayload } from "@/lib/saathi/reminders";
import { pushConfigured, sendPush, type PushSub } from "@/lib/push";
import { supabasePublic } from "@/lib/supabase-server";

export const maxDuration = 300;

const AI_UNTIL_MS = 200_000; // after this, the rest get the fixed words, so everyone's report is written in time
const AT_ONCE = 4;
const TTL = 3 * 3600;        // a "report ready" note is stale by midnight

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("", { status: 401 });
  const key = process.env.SAATHI_BOT_KEY;
  if (!key) return Response.json({ ok: false, error: "SAATHI_BOT_KEY is not set" }, { status: 500 });

  const db = supabasePublic();
  const { data, error } = await db.rpc("report_due", { p_key: key });
  if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
  const due = (data as ReportDue[] | null) ?? [];
  const started = Date.now();
  const counts = { due: due.length, written: 0, fixed_words: 0, failed: 0, notes_claimed: 0, sent: 0, gone: 0, push_failed: 0 };

  // 1. The reports, a few at a time.
  const written: ReportDue[] = [];
  let next = 0;
  const writer = async () => {
    while (next < due.length) {
      const d = due[next++];
      const useAI = Date.now() - started < AI_UNTIL_MS;
      if (!useAI) counts.fixed_words++;
      const ok = await writeDayReport(d, new Date(), useAI).catch((e) => { console.error("Report failed:", e instanceof Error ? e.message : e); return false; });
      if (ok) { counts.written++; written.push(d); } else counts.failed++;
    }
  };
  await Promise.all(Array.from({ length: Math.min(AT_ONCE, due.length) }, writer));

  // 2. "Your report is ready" on their phones. Claimed first, so a second run sends nothing twice.
  const withPhones = written.filter((d) => d.subs?.length);
  if (withPhones.length && pushConfigured()) {
    const claim = await db.rpc("push_claim", { p_key: key, p_slot: "report", p_items: withPhones.map((d) => ({ signup_id: d.signup_id, kind: "report" })) });
    if (claim.error) console.error("Could not claim the report notes:", claim.error.message);
    const claimed = new Set((claim.data as string[] | null) ?? []);
    counts.notes_claimed = claimed.size;
    const jobs = withPhones.filter((d) => claimed.has(d.signup_id))
      .flatMap((d) => (d.subs as PushSub[]).map((sub) => ({ sub, payload: reminderPayload("report", d.language ?? "en", d.name ?? "") })));
    const gone: string[] = [];
    let j = 0;
    const sender = async () => {
      while (j < jobs.length) {
        const job = jobs[j++];
        const r = await sendPush(job.sub, job.payload, { ttl: TTL, topic: "report" });
        if (r === "sent") counts.sent++; else if (r === "gone") { counts.gone++; gone.push(job.sub.endpoint); } else counts.push_failed++;
      }
    };
    await Promise.all(Array.from({ length: Math.min(10, jobs.length) }, sender));
    if (gone.length) {
      const { error: dropError } = await db.rpc("push_drop", { p_key: key, p_endpoints: gone });
      if (dropError) console.error("Could not forget old push addresses:", dropError.message);
    }
  }
  console.log("Day reports:", JSON.stringify(counts));
  return Response.json({ ok: true, ...counts });
}
