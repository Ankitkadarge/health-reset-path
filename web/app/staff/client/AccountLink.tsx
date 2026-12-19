"use client";
// Staff link a client's login account to their sign-up, after checking it is really them
// (for example on the phone call). Only then can the client see their approved plan on /app.
import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { when } from "@/lib/staff-types";

type Profile = { id: string; email: string | null; name: string | null; created_at: string; signup_id: string | null };

export function AccountLink({ signupId }: { signupId: string }) {
  const [linked, setLinked] = useState<Profile | null>(null);
  const [free, setFree] = useState<Profile[]>([]);
  const [pick, setPick] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const sb = supabaseBrowser();
    const [p, staff] = await Promise.all([
      sb.from("profiles").select("id, email, name, created_at, signup_id").order("created_at", { ascending: false }).limit(500),
      sb.from("staff").select("email"),
    ]);
    const staffEmails = new Set(((staff.data as { email: string }[]) ?? []).map((s) => s.email));
    const all = ((p.data as Profile[]) ?? []).filter((x) => !x.email || !staffEmails.has(x.email));
    setLinked(all.find((x) => x.signup_id === signupId) ?? null);
    setFree(all.filter((x) => !x.signup_id));
  }, [signupId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data from the database on open
    load();
  }, [load]);

  async function link(profileId: string | null) {
    const sb = supabaseBrowser();
    const { error } = profileId
      ? await sb.from("profiles").update({ signup_id: signupId }).eq("id", profileId)
      : await sb.from("profiles").update({ signup_id: null }).eq("id", linked!.id);
    setMsg(error ? error.message : profileId ? "Account linked. The client can now see their approved plan." : "Account unlinked.");
    setPick("");
    load();
  }

  return (
    <section className="staff-card">
      <h2>Client account</h2>
      {linked ? (
        <div className="row">
          <span>Linked to <strong>{linked.email}</strong>{linked.name && <> ({linked.name})</>}.</span>
          <button className="button button-secondary" onClick={() => link(null)}>Unlink</button>
        </div>
      ) : (
        <>
          <p className="muted">Not linked. Ask the client which email they used to create their account, then link it here. Only link after you are sure it is them.</p>
          {free.length === 0 ? (
            <p className="muted">No unlinked client accounts yet.</p>
          ) : (
            <div className="row">
              <label className="inline-field">
                Account{" "}
                <select value={pick} onChange={(e) => setPick(e.target.value)}>
                  <option value="">Choose…</option>
                  {free.map((f) => <option key={f.id} value={f.id}>{f.email}{f.name ? ` (${f.name})` : ""}, created {when(f.created_at)}</option>)}
                </select>
              </label>
              <button className="button button-primary" disabled={!pick} onClick={() => link(pick)}>Link account</button>
            </div>
          )}
        </>
      )}
      {msg && <p className="notice" role="status">{msg}</p>}
    </section>
  );
}
