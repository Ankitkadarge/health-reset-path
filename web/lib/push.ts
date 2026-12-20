// Phone notifications (web push) for Saathi's reminders. Server only.
// Keys, set in Vercel: NEXT_PUBLIC_VAPID_PUBLIC_KEY (also built into the app, browsers need it),
// VAPID_PRIVATE_KEY (secret, never in the app) and, if wanted, VAPID_SUBJECT (how push services can reach us).
// Without both keys nothing is sent and the app does not offer reminders.
import "server-only";
import { sendNotification } from "web-push";

export type PushSub = { endpoint: string; p256dh: string; auth: string };
export type PushResult = "sent" | "gone" | "failed";

// The same list as private.push_endpoint_ok in the database: only the browsers' own push services.
const PUSH_SERVICE = /^https:\/\/(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)\//;

export const pushEndpointOk = (endpoint: string) => endpoint.length <= 1000 && PUSH_SERVICE.test(endpoint);

export const pushConfigured = () => Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);

/**
 * Sends one notification. "gone" means the phone turned reminders off or the address expired:
 * forget it. ttl = seconds the push service keeps trying if the phone is off; after that it is dropped.
 */
export async function sendPush(sub: PushSub, payload: object, opts: { ttl: number; topic: string; urgency?: "normal" | "high" }): Promise<PushResult> {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey || !pushEndpointOk(sub.endpoint)) return "failed";
  try {
    await sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, JSON.stringify(payload), {
      vapidDetails: { subject: process.env.VAPID_SUBJECT || "https://health-reset-path.vercel.app", publicKey, privateKey },
      TTL: opts.ttl,
      topic: opts.topic, // a newer note with the same topic replaces one still waiting for the phone
      urgency: opts.urgency ?? "normal",
      timeout: 10_000,
    });
    return "sent";
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) return "gone";
    // The address itself is private to the client, so the log names only the push service.
    console.error("Push failed:", status ?? (e instanceof Error ? e.message : "error"), new URL(sub.endpoint).host);
    return "failed";
  }
}
