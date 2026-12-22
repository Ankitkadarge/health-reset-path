"use client";
// Saathi's phone reminders (web push), the client's side. The sending side: lib/push.ts and /api/cron/remind.
// Turning them on: the phone asks the person for permission, its browser makes a private push address for this
// phone, and we save it with their own sign-in (push_subscribe). A test note then arrives (remindersConfirmAction).
// Two places: a card at the top (never together with the home-screen card; "Not now" rests it for 14 days)
// and an on/off line under "Your details and choices".
// One phone, one person: logging out stops this phone's reminders, and so does someone else signing in here.
import { useEffect, useState, useSyncExternalStore } from "react";
import type { AppDict } from "@/lib/app-i18n";
import { supabaseClientArea } from "@/lib/supabase-browser";
import { reloadIfOutOfDate } from "@/lib/app-update";
import { Icon } from "../Icon";
import { useInstallCardShowing } from "./InstallCard";
import { remindersConfirmAction } from "./reminders-actions";

// Without this key (set in Vercel before the build) the app does not offer reminders at all.
const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
const OWNER = "hrp-reminders-for"; // which sign-in turned reminders on in this browser
const NOT_NOW = "hrp-reminders-not-now"; // when "Not now" was pressed on the card
const REST_DAYS = 14;

type Status = "checking" | "unsupported" | "ios-first" | "blocked" | "off" | "on";
type Snap = { status: Status; busy: boolean; failed: boolean; canAsk: boolean };

// Shared by the card and the settings line, so both always say the same thing.
const START: Snap = { status: "checking", busy: false, failed: false, canAsk: false };
let snap: Snap = START;
let started = false;
const listeners = new Set<() => void>();
const set = (p: Partial<Snap>) => { snap = { ...snap, ...p }; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const neverChanges = () => () => {};

const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } };
const forget = (k: string) => { try { localStorage.removeItem(k); } catch { /* storage blocked */ } };

const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const isStandalone = () => (navigator as Navigator & { standalone?: boolean }).standalone === true || matchMedia("(display-mode: standalone)").matches;
const pushSupported = () => window.isSecureContext && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const permission = () => ("Notification" in window ? Notification.permission : "denied");
const session = async () => (await supabaseClientArea().auth.getSession()).data.session;

// The public key as bytes, the form browsers want it in.
function keyBytes(key: string) {
  const raw = atob((key + "=".repeat((4 - (key.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}
// A subscription made with another key (after the keys were changed) can't receive our notes.
function ourKey(sub: PushSubscription) {
  const k = sub.options?.applicationServerKey;
  if (!k) return true;
  const a = new Uint8Array(k), b = keyBytes(PUBLIC_KEY);
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

async function newSubscription() {
  await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(PUBLIC_KEY) });
}

// Saves this phone's address with the signed-in person. "refused": the database said no (not signed in,
// or a push service we don't send to). "error": no answer, so leave things as they are.
async function save(sub: PushSubscription): Promise<"ok" | "refused" | "error"> {
  const j = sub.toJSON();
  const { data, error } = await supabaseClientArea().rpc("push_subscribe", { p_endpoint: j.endpoint ?? "", p_p256dh: j.keys?.p256dh ?? "", p_auth: j.keys?.auth ?? "" });
  return error ? "error" : data === true ? "ok" : "refused";
}

async function stop(sub: PushSubscription) {
  await Promise.all([
    supabaseClientArea().rpc("push_unsubscribe", { p_endpoint: sub.endpoint }).then(() => undefined, () => undefined),
    sub.unsubscribe().catch(() => false), // after this, the push service turns away any note for this address
  ]);
}

// Once per visit: where this phone stands.
async function check() {
  if (!pushSupported()) return set({ status: isIos() && !isStandalone() ? "ios-first" : "unsupported" });
  if (permission() === "denied") return set({ status: "blocked" });
  const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
  const me = (await session())?.user.id;
  const mine = Boolean(me) && read(OWNER) === me;
  let sub = await reg.pushManager.getSubscription().catch(() => null);
  if (sub && (!mine || !ourKey(sub))) {
    // Left over from someone else who used this phone, or from old keys: stop it.
    await sub.unsubscribe().catch(() => false);
    sub = null;
  }
  // Still wanted, but the browser dropped the address (browsers do that now and then): get a new one quietly.
  if (mine && !sub && permission() === "granted") sub = await newSubscription().catch(() => null);
  if (mine && sub) {
    const saved = await save(sub);
    if (saved !== "refused") return set({ status: "on", canAsk: false });
    await sub.unsubscribe().catch(() => false);
  }
  forget(OWNER);
  set({ status: "off", canAsk: permission() === "default" });
}

function useReminders(): Snap {
  const s = useSyncExternalStore(subscribe, () => snap, () => START);
  useEffect(() => {
    if (!PUBLIC_KEY || started) return;
    started = true;
    check().catch(() => set({ status: "unsupported" }));
  }, []);
  return s;
}

function turnOn() {
  if (snap.busy || !PUBLIC_KEY || !pushSupported()) return;
  set({ busy: true, failed: false });
  // Ask straight from the tap: iPhones only allow the question then.
  const asked = permission() === "granted" ? Promise.resolve("granted") : Promise.resolve(Notification.requestPermission());
  (async () => {
    const answer = await asked;
    if (answer !== "granted") return set({ busy: false, status: answer === "denied" ? "blocked" : "off", canAsk: answer === "default" });
    const s = await session();
    if (!s) throw new Error("signed out");
    const sub = await newSubscription();
    if ((await save(sub)) !== "ok") { await sub.unsubscribe().catch(() => false); throw new Error("not saved"); }
    write(OWNER, s.user.id);
    // A test note, so they see it work. If the push service won't take it, say so now, not silence at 8 tomorrow.
    // An older version of the app reloads without "Please try again": the reminders are saved already, only the test
    // note is skipped, and the reloaded page shows them as on.
    const test = await remindersConfirmAction(s.access_token, sub.endpoint).catch((err: unknown) => (reloadIfOutOfDate(err, false) ? null : { ok: false }));
    if (!test) return;
    if (!test.ok) { await stop(sub); forget(OWNER); throw new Error("test note failed"); }
    set({ busy: false, status: "on", canAsk: false });
  })().catch(() => set({ busy: false, failed: true, status: permission() === "denied" ? "blocked" : "off", canAsk: permission() === "default" }));
}

async function turnOff() {
  if (snap.busy) return;
  set({ busy: true, failed: false });
  const reg = await navigator.serviceWorker.getRegistration().catch(() => undefined);
  const sub = await reg?.pushManager.getSubscription().catch(() => null);
  if (sub) await stop(sub);
  forget(OWNER);
  set({ busy: false, status: "off", canAsk: permission() === "default" });
}

/** Before logging out: stop this phone's reminders, so the next person on this phone doesn't get them. */
export async function remindersSignOut() {
  try {
    if (PUBLIC_KEY && pushSupported()) {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) await Promise.race([stop(sub), new Promise((done) => setTimeout(done, 3000))]);
    }
  } catch { /* nothing was on */ }
  forget(OWNER);
  started = false;
  set(START);
}

const resting = () => Date.now() - (Number(read(NOT_NOW)) || 0) < REST_DAYS * 86_400_000;

export function RemindersCard({ t, ok }: { t: AppDict["reminders"]; ok: string }) {
  const s = useReminders();
  const installShowing = useInstallCardShowing();
  const rest = useSyncExternalStore(neverChanges, resting, () => true);
  const [used, setUsed] = useState(false); // the button here was pressed: show how it went
  const [closed, setClosed] = useState(false);

  if (!PUBLIC_KEY || closed) return null;
  if (!used && (installShowing || rest || s.status !== "off" || !s.canAsk)) return null;
  const bell = <span className="reminders-icon"><Icon name="bell" /></span>;

  if (used && (s.status === "on" || s.status === "blocked")) {
    return (
      <section className="card install-card reminders-card">
        {bell}
        <div>
          <p className={s.status === "on" ? "install-done" : undefined} role="status">{s.status === "on" ? t.on : t.blocked}</p>
          <div className="install-actions"><button className="link-button" onClick={() => setClosed(true)}>{ok}</button></div>
        </div>
      </section>
    );
  }
  return (
    // data-unsent: a reload for an app update waits while reminders are being turned on or off.
    <section className="card install-card reminders-card" aria-labelledby="reminders-title" data-unsent={s.busy ? "reminders" : undefined}>
      {bell}
      <div>
        <h2 id="reminders-title">{t.title}</h2>
        <p>{t.text}</p>
        {s.failed && <p className="reminders-failed" role="alert">{t.failed}</p>}
        <div className="install-actions">
          <button className="button button-primary" onClick={() => { setUsed(true); turnOn(); }} disabled={s.busy}>{t.button}</button>
          <button className="link-button" onClick={() => { write(NOT_NOW, String(Date.now())); setClosed(true); }}>{t.notNow}</button>
        </div>
      </div>
    </section>
  );
}

export function RemindersSetting({ t }: { t: AppDict["reminders"] }) {
  const s = useReminders();
  if (!PUBLIC_KEY || s.status === "checking") return null;
  const say = { unsupported: t.unsupported, "ios-first": t.iosFirst, blocked: t.blocked, off: t.off, on: t.on }[s.status];
  return (
    <div className="reminders-setting" data-unsent={s.busy ? "reminders" : undefined}>
      <h3>{t.label}</h3>
      <p role="status">{say}</p>
      {s.failed && <p className="reminders-failed" role="alert">{t.failed}</p>}
      {s.status === "off" && <button className="button button-secondary" onClick={turnOn} disabled={s.busy}>{t.button}</button>}
      {s.status === "on" && <button className="button button-secondary" onClick={turnOff} disabled={s.busy}>{t.turnOff}</button>}
    </div>
  );
}
