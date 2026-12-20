"use client";
// Chat with Saathi on the web. Same brain and safety checks as WhatsApp; the staff page sees every message.
import { useEffect, useRef, useState } from "react";
import { supabaseClientArea } from "@/lib/supabase-browser";
import type { ClientDict } from "@/lib/client-i18n";
import { chatAction } from "./actions";

type Msg = { id: string | number; direction: "in" | "out"; body: string };

// Shrink a photo in the browser before sending (long side 1280 px, JPEG), so it uploads fast on mobile data.
async function shrink(file: File): Promise<{ mime: string; base64: string; preview: string }> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  const url = c.toDataURL("image/jpeg", 0.8);
  return { mime: "image/jpeg", base64: url.split(",")[1], preview: url };
}

export function SaathiChat({ a, errors, signupId, version, onActivity }: {
  a: ClientDict["app"]; errors: ClientDict["errors"]; signupId: string; version: number; onActivity: () => void;
}) {
  const [msgs, setMsgs] = useState<Msg[] | null>(null);
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<{ mime: string; base64: string; preview: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    supabaseClientArea().from("messages").select("id, direction, body").eq("signup_id", signupId)
      .order("created_at", { ascending: false }).limit(50)
      .then(({ data }) => setMsgs(((data as Msg[]) ?? []).reverse()));
  }, [signupId, version]);

  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [msgs]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (busy || (!text.trim() && !photo)) return;
    setBusy(true); setError("");
    const said = text.trim() || "📷";
    setMsgs((m) => [...(m ?? []), { id: `me-${Date.now()}`, direction: "in", body: said }]);
    const { data } = await supabaseClientArea().auth.getSession();
    const r = await chatAction(data.session?.access_token ?? "", text.trim(), photo ? { mime: photo.mime, base64: photo.base64 } : undefined)
      .catch((err: unknown) => { console.error("chat send failed", err); return { ok: false as const, error: "bad" as const }; });
    setBusy(false);
    if (r.ok) {
      setText(""); setPhoto(null);
      setMsgs((m) => [...(m ?? []), { id: `saathi-${Date.now()}`, direction: "out", body: r.reply }]);
      onActivity();
    } else {
      setMsgs((m) => (m ?? []).slice(0, -1));
      setError(r.error === "too_many" ? a.errTooMany : r.error === "signin" ? a.errSignin : errors.generic);
    }
  }

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try { setPhoto(await shrink(f)); } catch { setError(errors.generic); }
  }

  return (
    <section className="card chat-card">
      <h2>{a.chatTitle}</h2>
      <p className="card-note">{a.chatHint}</p>
      <ol className="client-chat" aria-live="polite">
        {msgs && msgs.length === 0 && <li className="chat-empty">{a.chatEmpty}</li>}
        {msgs?.map((m) => (
          <li key={m.id} className={m.direction === "in" ? "from-me" : "from-saathi"}>
            <span className="who">{m.direction === "in" ? a.you : "Saathi"}</span>
            <p>{m.body}</p>
          </li>
        ))}
        {busy && <li className="from-saathi typing"><span className="who">Saathi</span><p>…</p></li>}
      </ol>
      <div ref={end} aria-hidden="true" />
      {photo && (
        <div className="chat-photo">
          {/* eslint-disable-next-line @next/next/no-img-element -- local preview of the client's own photo */}
          <img src={photo.preview} alt="" />
          <button type="button" className="link-button" onClick={() => setPhoto(null)}>{a.removePhoto}</button>
        </div>
      )}
      <form className="chat-form" onSubmit={send}>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={pick} />
        <button type="button" className="button button-secondary" onClick={() => fileRef.current?.click()} disabled={busy}>{a.addPhoto}</button>
        <label htmlFor="chat-input" className="visually-hidden">{a.chatPlaceholder}</label>
        <input id="chat-input" value={text} maxLength={2000} placeholder={a.chatPlaceholder} onChange={(e) => setText(e.target.value)} disabled={busy} />
        <button className="button button-primary" disabled={busy || (!text.trim() && !photo)}>{a.send}</button>
      </form>
      {error && <p className="form-alert" role="alert">{error}</p>}
    </section>
  );
}
