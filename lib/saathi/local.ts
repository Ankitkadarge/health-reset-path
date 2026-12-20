// Saathi with the local JSON store (terminal chat and local testing). The website uses Supabase instead.
import { respond, type Incoming, type Outcome } from "./saathi.js";
import { store } from "../store.js";

export type ApprovedPlan = { client_id: string; status: string; profile: { name: string; language?: string }; plan: unknown };
export type { Incoming, Outcome };

export async function handleMessage(p: ApprovedPlan, msg: Incoming): Promise<Outcome> {
  const id = p.client_id, text = (msg.text ?? "").trim(), conv = store.conversation(id);
  const history = store.recentMessages(id, 10).map((m) => ({ from: m.from, text: m.text }));
  store.addMessage({ client_id: id, from: "client", text: text || "[photo]" });
  store.updateConversation(id, { last_client_message_at: new Date().toISOString() });
  const out = await respond({ name: p.profile.name, language: p.profile.language, plan: p.status === "approved" ? p.plan : null, consent: conv.consent, urgent_open: conv.urgent_open, history }, msg);
  const e = out.effects;
  if (e.alert) store.addAlert({ client_id: id, ...e.alert });
  if (e.checkin) store.addCheckin({ client_id: id, type: e.checkin.type, raw_message: e.checkin.raw_message, photo_url: e.checkin.had_photo ? "(photo received)" : null, ai_assessment: { on_plan: e.checkin.on_plan, notes: e.checkin.notes } });
  if (e.consent) store.updateConversation(id, { consent: e.consent });
  if (e.delete) store.updateConversation(id, { deletion_requested_at: new Date().toISOString() });
  if (e.urgent) store.updateConversation(id, { urgent_open: true });
  store.addMessage({ client_id: id, from: "saathi", text: out.reply });
  return out;
}
