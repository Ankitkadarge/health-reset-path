// A small local store (one JSON file) for Day 2. Day 3 replaces it with Supabase, keeping the same functions.
// Holds only synthetic test data for now. data/store/ is not committed.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { randomUUID } from "node:crypto";

export type Checkin = {
  id: string; client_id: string; date: string; type: "meal_photo" | "sleep" | "movement" | "medication" | "mood" | "free_text";
  raw_message: string; photo_url: string | null; ai_assessment: { on_plan: "yes" | "partly" | "no" | "n/a"; notes: string }; created_at: string;
};
export type Alert = {
  id: string; client_id: string; severity: "urgent" | "review"; reason: string; message_excerpt: string;
  created_at: string; resolved_by: string | null; resolved_at: string | null;
};
export type Message = { client_id: string; from: "client" | "saathi"; text: string; at: string };
export type Conversation = { client_id: string; consent: "given" | "withdrawn"; deletion_requested_at: string | null; urgent_open: boolean; last_client_message_at: string | null };

type DB = { checkins: Checkin[]; alerts: Alert[]; messages: Message[]; conversations: Record<string, Conversation> };

const FILE = process.env.STORE_FILE || "data/store/db.json";
const load = (): DB => (existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : { checkins: [], alerts: [], messages: [], conversations: {} });
const save = (db: DB) => { mkdirSync(FILE.replace(/[\\/][^\\/]+$/, ""), { recursive: true }); writeFileSync(FILE, JSON.stringify(db, null, 2)); };
const now = () => new Date().toISOString();

export const store = {
  conversation(client_id: string): Conversation {
    return load().conversations[client_id] ?? { client_id, consent: "given", deletion_requested_at: null, urgent_open: false, last_client_message_at: null };
  },
  updateConversation(client_id: string, patch: Partial<Conversation>) {
    const db = load(); db.conversations[client_id] = { ...this.conversation(client_id), ...db.conversations[client_id], ...patch }; save(db);
  },
  addMessage(m: Omit<Message, "at">) { const db = load(); db.messages.push({ ...m, at: now() }); save(db); },
  recentMessages(client_id: string, n = 10): Message[] { return load().messages.filter((m) => m.client_id === client_id).slice(-n); },
  addCheckin(c: Omit<Checkin, "id" | "created_at" | "date">): Checkin {
    const db = load(), row = { ...c, id: randomUUID(), date: now().slice(0, 10), created_at: now() }; db.checkins.push(row); save(db); return row;
  },
  addAlert(a: Omit<Alert, "id" | "created_at" | "resolved_by" | "resolved_at">): Alert {
    const db = load(), row = { ...a, id: randomUUID(), created_at: now(), resolved_by: null, resolved_at: null }; db.alerts.push(row); save(db); return row;
  },
  checkins(client_id: string) { return load().checkins.filter((c) => c.client_id === client_id); },
  alerts(client_id?: string) { return load().alerts.filter((a) => !client_id || a.client_id === client_id); },
};
