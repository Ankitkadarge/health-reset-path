// Demo mode (supabase/migrations/20261222200000_demo_plans.sql): while it is on, first plans reach people before a
// clinician reviews them, so the page says so next to each of its "a clinician approves" promises: the top of the
// page, step 2 of How it works, the plan example, the first safety promise, the first line of "Every programme
// includes" and the end of the page (app/[lang]/page.tsx; tests/demo-mode.test.ts checks the list positions).
//
// The page asks the database itself, when it is built, and the answer is kept for a minute. So the notes are part of
// the page from the first moment: nothing appears late and moves the page (the top of the page included), and they
// show without JavaScript too. After demo mode is switched on or off, the page follows within a minute or two of the
// next visit, and it is served as usual while it is being remade.
// A plain fetch, so the page loads no database library. If the database can't be asked, or there is none (a build on
// a laptop), the notes stay off, as on the join form.
import { cacheLife } from "next/cache";

export async function demoPlansOn(): Promise<boolean> {
  "use cache";
  // Asked again at most once a minute while people visit; kept for up to a day if nobody does.
  cacheLife({ stale: 300, revalidate: 60, expire: 86400 });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return false;
  try {
    const r = await fetch(`${url}/rest/v1/rpc/demo_plans_on`, {
      method: "POST",
      headers: { apikey: key, "Content-Type": "application/json" },
      body: "{}",
      signal: AbortSignal.timeout(5000),
    });
    return r.ok && (await r.json()) === true;
  } catch {
    return false;
  }
}

export function DemoNote({ text }: { text: string }) {
  return (
    <p className="lp-demo-note" role="note">
      {text}
    </p>
  );
}
