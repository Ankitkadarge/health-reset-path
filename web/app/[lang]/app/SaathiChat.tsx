"use client";
// Chat with Saathi: the heart of the app. Same brain and safety checks everywhere; the care team sees every message.
// One-tap chips above the box log the most common check-ins without typing.
// With `fill`, the chat takes the rest of the screen (down to the tab bar), like a messaging app.
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import { clientToken, supabaseClientArea } from "@/lib/supabase-browser";
import { dropDraft, keepDraft, keepOnUpdate, peekDraft, reloadIfOutOfDate, restartIfStuck } from "@/lib/app-update";
import { LIMIT, isTimedOut, withTimeLimit } from "@/lib/time-limit";
import { fill, type ClientDict } from "@/lib/client-i18n";
import type { AppDict } from "@/lib/app-i18n";
import type { Lang } from "@/lib/i18n";
import { chatAction, quickAction } from "./actions";
import { PlanChangeForm } from "./PlanChangeForm";
import { Icon } from "../Icon";
import { plain } from "./ui";

type Msg = { id: string | number; direction: "in" | "out"; body: string; created_at?: string };
type Photo = { mime: string; base64: string; preview: string };

// What was in the message box (and the photo) when the page reloaded for an app update, or restarted because a send
// got no answer in time: put back once, for the same person only (lib/app-update.ts). `owner`: their sign-up.
// `sending`: the words of a send still waiting then, and when it started (see keptSending).
type Sending = { text: string; at: number };
type ChatDraft = { text: string; photo: { mime: string; base64: string } | null; sending?: Sending };
function keptText(owner: string): string {
  const t = peekDraft<ChatDraft>("chat", owner)?.text;
  return typeof t === "string" ? t.slice(0, 2000) : "";
}
// A send that was still waiting when the page restarted may have arrived after all. Then the chat history shows it,
// and the words are not put back, or the person might send them twice.
function keptSending(owner: string): Sending | null {
  const s = peekDraft<ChatDraft>("chat", owner)?.sending;
  return s && typeof s.text === "string" && typeof s.at === "number" ? s : null;
}
function keptPhoto(owner: string): Photo | null {
  const p = peekDraft<ChatDraft>("chat", owner)?.photo;
  if (!p || typeof p.base64 !== "string" || !/^image\/(jpeg|png|webp)$/.test(p.mime)) return null;
  return { mime: p.mime, base64: p.base64, preview: `data:${p.mime};base64,${p.base64}` };
}

// Shrink a photo in the browser before sending (long side 1280 px, JPEG), so it uploads fast on mobile data.
async function shrink(file: File): Promise<Photo> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  const url = c.toDataURL("image/jpeg", 0.8);
  return { mime: "image/jpeg", base64: url.split(",")[1], preview: url };
}

// Saathi's longer messages (the welcome, today's list, the day's report) mark bold words with *stars*, as in
// WhatsApp. Shown as bold here; line breaks already show (the bubble keeps them). Plain text, never HTML.
function Rich({ text }: { text: string }) {
  const parts = text.split(/\*([^*\n]+)\*/g);
  return <>{parts.map((t, i) => (i % 2 ? <strong key={i}>{t}</strong> : <Fragment key={i}>{t}</Fragment>))}</>;
}

const istDay = (iso: string, lang: Lang) =>
  new Date(iso).toLocaleDateString(lang === "en" ? "en-IN" : `${lang}-IN`, { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short" });
const istTime = (iso: string, lang: Lang) =>
  new Date(iso).toLocaleTimeString(lang === "en" ? "en-IN" : `${lang}-IN`, { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false });

// How far the chat starts from the top of the page, kept in --chat-top so the CSS can size it to end above the
// tab bar. Measured again when anything above it changes size (a card closed, fonts loaded, the phone turned).
function useChatTop(fill: boolean) {
  const card = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = card.current;
    if (!fill || !el) return;
    const measure = () => el.style.setProperty("--chat-top", `${Math.round(el.getBoundingClientRect().top + window.scrollY)}px`);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(document.body);
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    return () => { watch.disconnect(); window.removeEventListener("resize", measure); };
  }, [fill]);
  return card;
}

export function SaathiChat({ lang, a, app, errors, signupId, version, canCheckIn, fill: fillScreen = false, shown = true, onActivity }: {
  lang: Lang; a: ClientDict["app"]; app: AppDict; errors: ClientDict["errors"]; signupId: string; version: number;
  canCheckIn: boolean; fill?: boolean; onActivity: () => void;
  /** false while another tab is open: the chat stays on the page, hidden, and is measured and scrolled again when back. */
  shown?: boolean;
}) {
  const [msgs, setMsgs] = useState<Msg[] | null>(null);
  const [text, setText] = useState(() => keptText(signupId));
  const [photo, setPhoto] = useState<Photo | null>(() => keptPhoto(signupId));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [walkOpen, setWalkOpen] = useState(false);
  const [minutes, setMinutes] = useState("");
  const [changeOpen, setChangeOpen] = useState(() => peekDraft("plan-change", signupId) !== null);
  const list = useRef<HTMLOListElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const card = useChatTop(fillScreen && shown);
  const sending = useRef<Sending | null>(null); // the send waiting for its answer
  // The send that was waiting when the page restarted (read once), and whether the history was checked for it.
  const [sentBefore] = useState(() => keptSending(signupId));
  const sentChecked = useRef(false);

  useEffect(() => {
    // A message and Saathi's reply are saved at the same instant, so the time alone can't tell which came first.
    // The id can: it grows with each saved message, so the reply always sorts after what it answers.
    supabaseClientArea().from("messages").select("id, direction, body, created_at").eq("signup_id", signupId)
      .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(60)
      .then(({ data }) => {
        const got = ((data as Msg[]) ?? []).reverse();
        setMsgs(got);
        if (!sentBefore?.text || sentChecked.current) return;
        sentChecked.current = true;
        // The send that was waiting when the page restarted arrived after all: its words don't go back in the box.
        const last = [...got].reverse().find((m) => m.direction === "in");
        if (last?.created_at && last.body.trim() === sentBefore.text && Date.parse(last.created_at) > sentBefore.at - 60_000) {
          setText((t) => (t.trim() === sentBefore.text ? "" : t));
          setPhoto(null);
        }
      });
  }, [signupId, version, sentBefore]);

  useEffect(() => { if (shown && list.current) list.current.scrollTop = list.current.scrollHeight; }, [msgs, busy, shown]);

  // A reload for an app update keeps the message box and photo; they are back in place now, so forget the copy.
  useEffect(() => dropDraft("chat"), []);
  useEffect(() => keepOnUpdate(() => {
    if (!text.trim() && !photo) return;
    const kept: ChatDraft = { text, photo: photo && { mime: photo.mime, base64: photo.base64 }, ...(sending.current && { sending: sending.current }) };
    if (!keepDraft("chat", kept, signupId)) keepDraft("chat", { ...kept, photo: null }, signupId); // a photo too big to keep: the words at least
  }), [text, photo, signupId]);

  const failText = (e: string) => (e === "too_many" ? a.errTooMany : e === "signin" ? a.errSignin : e === "paused" ? a.errPaused
    : e === "offline" ? errors.offline : errors.generic);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (busy || (!text.trim() && !photo)) return;
    setBusy(true); setError("");
    const said = text.trim() || "📷";
    sending.current = { text: text.trim(), at: Date.now() };
    setMsgs((m) => [...(m ?? []), { id: `me-${Date.now()}`, direction: "in", body: said }]);
    // Each wait has a time limit (lib/time-limit.ts): the sign-in token, then Saathi's reply.
    const r = await clientToken()
      .then((token) => withTimeLimit(chatAction(token, text.trim(), photo ? { mime: photo.mime, base64: photo.base64 } : undefined), LIMIT.reply, "request"))
      .catch((err: unknown) => {
        // This page is an older version of the app, or a wait never finished: reloading, and the message is kept.
        if (reloadIfOutOfDate(err) || restartIfStuck(err)) return null;
        console.error("chat send failed", err);
        return { ok: false as const, error: isTimedOut(err) ? ("offline" as const) : ("bad" as const) };
      });
    if (!r) return;
    sending.current = null;
    setBusy(false);
    if (r.ok) {
      setText(""); setPhoto(null);
      setMsgs((m) => [...(m ?? []), { id: `saathi-${Date.now()}`, direction: "out", body: r.reply }]);
      onActivity();
    } else {
      setMsgs((m) => (m ?? []).slice(0, -1));
      setError(failText(r.error));
    }
  }

  async function quick(kind: "sleep_good" | "meds_taken" | "walk") {
    if (busy) return;
    setBusy(true); setError("");
    const r = await clientToken()
      .then((token) => withTimeLimit(quickAction(token, kind, lang, kind === "walk" ? Number(minutes) : undefined), LIMIT.action, "request"))
      .catch((err: unknown) => (reloadIfOutOfDate(err) || restartIfStuck(err) ? null
        : { ok: false as const, error: isTimedOut(err) ? ("offline" as const) : ("bad" as const) }));
    if (!r) return; // reloading for the new version of the app, or to reconnect
    setBusy(false);
    if (r.ok) { setWalkOpen(false); setMinutes(""); onActivity(); } else setError(failText(r.error));
  }

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const box = e.target;
    const f = box.files?.[0];
    if (!f) return;
    // The file stays in its box until the photo is ready, so a reload for an app update waits for it (lib/app-update.ts).
    try { setPhoto(await shrink(f)); } catch { setError(errors.generic); } finally { box.value = ""; }
  }

  let lastDay = "";
  return (
    <section ref={card} className={fillScreen ? "card chat-card chat-fill" : "card chat-card"} aria-labelledby="chat-title">
      <div className="saathi-head">
        {/* The same face as on the home page. The heading next to it says Saathi is an AI companion, and the line
            under it that Saathi is not a doctor, with the emergency number, always in sight while chatting. */}
        <Image className="saathi-avatar" src="/saathi.jpg" alt="" width={40} height={40} />
        <div className="saathi-head-text">
          <h2 id="chat-title">{a.chatTitle}</h2>
          <p className="saathi-sub"><Icon name="call" />{a.aiNotDoctor}</p>
        </div>
      </div>
      <ol className="client-chat" ref={list} aria-live="polite">
        {msgs && msgs.length === 0 && (
          <li className="chat-empty">
            <Image className="chat-empty-face" src="/saathi.jpg" alt="" width={64} height={64} />
            <span>{a.chatEmpty}</span>
          </li>
        )}
        {msgs?.map((m) => {
          const day = m.created_at ? istDay(m.created_at, lang) : "";
          const divider = day && day !== lastDay ? <li className="chat-day" aria-hidden="true">{day}</li> : null;
          if (day) lastDay = day;
          return (
            <Fragment key={m.id}>
              {divider}
              <li className={m.direction === "in" ? "from-me" : "from-saathi"}>
                <span className="who">{m.direction === "in" ? a.you : "Saathi"}</span>
                <p>
                  {m.direction === "out" ? <Rich text={m.body} /> : m.body}
                  {m.created_at && <time className="msg-time" dateTime={m.created_at}>{istTime(m.created_at, lang)}</time>}
                </p>
              </li>
            </Fragment>
          );
        })}
        {busy && (
          <li className="from-saathi typing" data-unsent="chat">
            <span className="who">Saathi</span>
            <p><span className="typing-dot" /><span className="typing-dot" /><span className="typing-dot" /><span className="visually-hidden">…</span></p>
          </li>
        )}
      </ol>

      <div className="chat-tools">
        {canCheckIn && !changeOpen && (
          <div className="chat-chips" role="group" aria-label={a.quickTitle}>
            <button type="button" className="chip" onClick={() => quick("sleep_good")} disabled={busy}><Icon name="moon" />{plain(app.chips.slept)}</button>
            <button type="button" className="chip" onClick={() => quick("meds_taken")} disabled={busy}><Icon name="pill" />{plain(app.chips.meds)}</button>
            <button type="button" className="chip" onClick={() => setWalkOpen((o) => !o)} aria-expanded={walkOpen} disabled={busy}><Icon name="walk" />{plain(app.chips.walked)}</button>
            <button type="button" className="chip" onClick={() => fileRef.current?.click()} disabled={busy}><Icon name="camera" />{plain(app.chips.meal)}</button>
            <button type="button" className="chip chip-quiet" onClick={() => setChangeOpen(true)} disabled={busy}><Icon name="help" />{plain(app.chips.notWorking)}</button>
          </div>
        )}
        {walkOpen && canCheckIn && !changeOpen && (
          <form className="quick-row chat-walk" onSubmit={(e) => { e.preventDefault(); if (minutes !== "") quick("walk"); }}>
            <label htmlFor="walk-min">{app.walkedPrompt}</label>
            <input id="walk-min" type="number" inputMode="numeric" min={0} max={300} value={minutes} onChange={(e) => setMinutes(e.target.value)} />
            <button className="button button-primary" disabled={busy || minutes === ""}>{a.logWalk}</button>
          </form>
        )}
        {changeOpen && (
          <PlanChangeForm lang={lang} app={app} errors={errors} a={a} owner={signupId}
            onClose={() => setChangeOpen(false)} onSent={() => { setChangeOpen(false); onActivity(); }} />
        )}

        {photo && (
          // data-unsent: a photo picked and not sent yet. An update waits for it: it can be too big to keep across a reload.
          <div className="chat-photo" data-unsent="photo">
            {/* eslint-disable-next-line @next/next/no-img-element -- local preview of the client's own photo */}
            <img src={photo.preview} alt="" />
            <button type="button" className="link-button" onClick={() => setPhoto(null)}>{a.removePhoto}</button>
          </div>
        )}
        {!changeOpen && (
          <form className="chat-form composer" onSubmit={send}>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={pick} />
            <button type="button" className="composer-button composer-photo" onClick={() => fileRef.current?.click()} disabled={busy} aria-label={plain(a.addPhoto)}>
              <Icon name="camera" />
            </button>
            <label htmlFor="chat-input" className="visually-hidden">{a.chatPlaceholder}</label>
            <input id="chat-input" data-kept="" value={text} maxLength={2000} placeholder={a.chatPlaceholder} onChange={(e) => setText(e.target.value)} disabled={busy} autoComplete="off" />
            <button className="composer-button composer-send" disabled={busy || (!text.trim() && !photo)} aria-label={a.send}>
              <Icon name="send" />
            </button>
          </form>
        )}
        {error && <p className="form-alert" role="alert">{error}</p>}
        {/* What to say: while the chat is new. Later the chips and the camera say it. */}
        {(!fillScreen || (msgs !== null && msgs.length < 4)) && <p className="hint chat-hint">{fill(a.chatHint, {})}</p>}
      </div>
    </section>
  );
}
