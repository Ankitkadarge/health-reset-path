"use client";
// Demo mode (supabase/migrations/20261222200000_demo_plans.sql): while it is on, first plans reach people before a
// clinician reviews them, so the page says so next to its "a clinician approves" promises. Shown only when the
// database says demo mode is on; nothing without JavaScript or if the answer does not come. A plain fetch, so the
// landing page loads no database library. It sits below the first screen, so appearing late moves nothing in view.
import { useEffect, useState } from "react";

export function DemoNote({ text }: { text: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) return;
    const stop = new AbortController();
    fetch(`${url}/rest/v1/rpc/demo_plans_on`, { method: "POST", headers: { apikey: key, "Content-Type": "application/json" }, body: "{}", signal: stop.signal })
      .then((r) => (r.ok ? r.json() : false))
      .then((v) => setOn(v === true))
      .catch(() => {});
    return () => stop.abort();
  }, []);
  return on ? <p className="lp-demo-note" role="note">{text}</p> : null;
}
