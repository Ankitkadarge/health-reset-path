"use client";
// Sign-in gate for staff pages. Sign-in is by a one-time email link: no passwords.
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import type { Session } from "@supabase/supabase-js";
import { supabaseBrowser } from "@/lib/supabase-browser";
import type { Me } from "@/lib/staff-types";

type State =
  | { kind: "loading" }
  | { kind: "signed-out" }
  | { kind: "not-staff"; email: string }
  | { kind: "ready"; me: Me; session: Session };

export function StaffShell({ children }: { children: (me: Me, session: Session) => ReactNode }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const waiting = useRef(false); // true while showing the sign-in box
  useEffect(() => { waiting.current = state.kind === "signed-out"; }, [state.kind]);

  useEffect(() => {
    const sb = supabaseBrowser();
    let alive = true;
    async function load(session: Session | null) {
      if (!session) return alive && setState({ kind: "signed-out" });
      const { data } = await sb.rpc("whoami");
      if (!alive) return;
      const me = (data as Me[] | null)?.[0];
      setState(me ? { kind: "ready", me, session } : { kind: "not-staff", email: session.user.email ?? "" });
    }
    sb.auth.getSession().then(({ data }) => load(data.session));
    const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") load(session);
      else if (event === "TOKEN_REFRESHED" && session)
        setState((s) => (s.kind === "ready" ? { ...s, session } : s));
    });
    // The email link opens in a NEW tab, which saves the sign-in in this browser.
    // This waiting tab reloads when it notices that (another tab wrote it, or you came back to this tab).
    const signedInElsewhere = () => Object.keys(localStorage).some((k) => k.startsWith("ryh-staff") && localStorage.getItem(k)?.includes("access_token"));
    const check = () => { if (alive && document.visibilityState === "visible" && waiting.current && signedInElsewhere()) location.reload(); };
    const onStorage = (e: StorageEvent) => { if (e.key?.startsWith("ryh-staff")) check(); };
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      alive = false;
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
      sub.subscription.unsubscribe();
    };
  }, []);

  const signOut = () => supabaseBrowser().auth.signOut();

  return (
    <>
      <header className="staff-top">
        <Link className="staff-brand" href="/staff">Health Reset Path · Staff</Link>
        {state.kind === "ready" && (
          <span className="staff-who">
            {state.me.name} ({state.me.role})
            <button className="link-button" onClick={signOut}>Sign out</button>
          </span>
        )}
      </header>
      <main className="staff-main">
        {state.kind === "loading" && <p>Loading…</p>}
        {state.kind === "signed-out" && <SignIn />}
        {state.kind === "not-staff" && (
          <div className="notice notice-error">
            <p><strong>{state.email}</strong> is not on the staff list, so there is nothing to show.</p>
            <button className="button button-secondary" onClick={signOut}>Sign out</button>
          </div>
        )}
        {state.kind === "ready" && children(state.me, state.session)}
      </main>
    </>
  );
}

function SignIn() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await supabaseBrowser().auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: `${location.origin}/staff` },
    });
    setBusy(false);
    if (error) setError(error.message);
    else setSent(true);
  }

  if (sent)
    return (
      <div className="notice">
        <h1>Check your email</h1>
        <p>We sent a sign-in link to <strong>{email}</strong>. Open it on this device, in this browser. It works once.</p>
        <p>The staff page opens in a new tab. This tab will switch too, or you can close it.</p>
      </div>
    );

  return (
    <form className="signin" onSubmit={send}>
      <h1>Staff sign-in</h1>
      <p>Enter your work email. We will send you a one-time sign-in link.</p>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      {error && <p className="notice notice-error" role="alert">{error}</p>}
      <button className="button button-primary" disabled={busy}>{busy ? "Sending…" : "Send sign-in link"}</button>
    </form>
  );
}
