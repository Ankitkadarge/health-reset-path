"use server";
// Saathi's phone reminders: right after a client turns them on, one test note to this phone,
// so they see that it works (and we know the push service took it). The client proves who they are with their
// own sign-in, and the database only gives back a push address that this same person saved.
import { createClient } from "@supabase/supabase-js";
import { reminderPayload } from "@/lib/saathi/reminders";
import { pushConfigured, sendPush, type PushSub } from "@/lib/push";

type Mine = PushSub & { language: string; name: string };

export async function remindersConfirmAction(accessToken: string, endpoint: string): Promise<{ ok: boolean }> {
  if (typeof accessToken !== "string" || accessToken.length < 20 || accessToken.length > 4000) return { ok: false };
  if (typeof endpoint !== "string" || endpoint.length > 1000 || !pushConfigured()) return { ok: false };
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: u } = await db.auth.getUser(accessToken);
  if (!u.user) return { ok: false };
  const { data } = await db.rpc("push_mine", { p_endpoint: endpoint });
  const mine = data as Mine | null;
  if (!mine?.endpoint) return { ok: false };
  const r = await sendPush(mine, reminderPayload("confirm", mine.language, mine.name), { ttl: 600, topic: "confirm", urgency: "high" });
  if (r === "gone") await db.rpc("push_unsubscribe", { p_endpoint: endpoint });
  return { ok: r === "sent" };
}
