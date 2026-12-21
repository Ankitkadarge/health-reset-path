// Saathi's phone reminders, run by Vercel Cron twice a day (see vercel.json):
// /api/cron/remind/morning around 08:00 India time, /api/cron/remind/evening around 19:00.
// Only clients who turned reminders on in the app, with an approved plan. lib/saathi/reminders.ts decides who:
//   already in the app today: nothing, except one evening note if steps of today's list are left ("4 of 7 done");
//   quiet since yesterday: morning and evening; 2 quiet days: one gentle morning note (the daily round tells
//   the care team); after that: nothing.
// Never sent after STOP, after a deletion request or while an urgent alert is open (the database leaves those out).
// The note never shows health details. Each slot is claimed before sending, so a repeated run sends nothing twice.
// Vercel sends "Authorization: Bearer $CRON_SECRET". Without CRON_SECRET set, this address refuses every call.
import { pickReminder, reminderPayload, type ReminderKind, type Slot, type StepCounts } from "@/lib/saathi/reminders";
import { dayItems, progress, type Tick } from "@/lib/saathi/checklist";
import { pushConfigured, sendPush, type PushSub } from "@/lib/push";
import { supabasePublic } from "@/lib/supabase-server";

export const maxDuration = 60;

type Due = {
  signup_id: string; name: string | null; language: string | null; quiet_days: number; subs: PushSub[];
  plan?: unknown; plan_approved_at?: string | null; programme_day?: number | null; ticks?: Tick[] | null; // the plan only in the evening
};

/** In the evening, for a client already here today: how much of today's list is done and how much is left. */
function listToday(slot: Slot, d: Due): { left: number; counts: StepCounts } | null {
  if (slot !== "evening" || d.quiet_days !== 0 || !d.plan) return null;
  const items = dayItems(d.plan, { programmeDay: d.programme_day ?? null, approvedAt: d.plan_approved_at ?? null });
  if (!items.length) return null;
  const p = progress(items, d.ticks);
  return { left: p.left, counts: { done: p.done, total: p.total } };
}

// How long a push service keeps trying a phone that is switched off: a morning note is stale by lunch.
const TTL: Record<Slot, number> = { morning: 6 * 3600, evening: 4 * 3600 };
const AT_ONCE = 10;

export async function GET(req: Request, ctx: RouteContext<"/api/cron/remind/[slot]">) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("", { status: 401 });
  const { slot } = await ctx.params;
  if (slot !== "morning" && slot !== "evening") return new Response("", { status: 404 });
  const key = process.env.SAATHI_BOT_KEY;
  if (!key) return Response.json({ ok: false, error: "SAATHI_BOT_KEY is not set" }, { status: 500 });
  if (!pushConfigured()) return Response.json({ ok: false, error: "VAPID keys are not set" }, { status: 500 });

  const db = supabasePublic();
  const { data, error } = await db.rpc("push_reminders_due", { p_key: key, p_slot: slot });
  if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
  const due = (data as Due[] | null) ?? [];
  const picks = due.flatMap((d) => {
    const today = listToday(slot, d);
    const kind = pickReminder(slot, d.quiet_days, today?.left ?? null);
    return kind ? [{ d, kind, steps: today?.counts }] : [];
  });
  const counts = { slot, reminders_on: due.length, due: picks.length, claimed: 0, sent: 0, gone: 0, failed: 0 };

  // Claim first: if this runs twice (a retry, or two at once), the second finds nothing left to send.
  let jobs: { sub: PushSub; payload: object }[] = [];
  if (picks.length) {
    const claim = await db.rpc("push_claim", { p_key: key, p_slot: slot, p_items: picks.map((p) => ({ signup_id: p.d.signup_id, kind: p.kind })) });
    if (claim.error) return Response.json({ ok: false, error: claim.error.message }, { status: 500 });
    const claimed = new Set((claim.data as string[] | null) ?? []);
    counts.claimed = claimed.size;
    jobs = picks.filter((p) => claimed.has(p.d.signup_id)).flatMap(({ d, kind, steps }: { d: Due; kind: ReminderKind; steps?: StepCounts }) => {
      const payload = reminderPayload(kind, d.language ?? "en", d.name ?? "", steps);
      return d.subs.map((sub) => ({ sub, payload }));
    });
  }

  const gone: string[] = [];
  let next = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const j = jobs[next++];
      const r = await sendPush(j.sub, j.payload, { ttl: TTL[slot], topic: slot });
      counts[r]++;
      if (r === "gone") gone.push(j.sub.endpoint);
    }
  };
  await Promise.all(Array.from({ length: Math.min(AT_ONCE, jobs.length) }, worker));

  // Phones that turned reminders off (or whose address expired): forget them.
  if (gone.length) {
    const { error: dropError } = await db.rpc("push_drop", { p_key: key, p_endpoints: gone });
    if (dropError) console.error("Could not forget old push addresses:", dropError.message);
  }
  console.log("Reminders:", JSON.stringify(counts));
  return Response.json({ ok: true, ...counts });
}
