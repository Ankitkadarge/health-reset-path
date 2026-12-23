// Demo mode (supabase/migrations/20261222200000_demo_plans.sql): while it is on, first plans reach people before a
// clinician reviews them, so the page says so next to each of its "a clinician approves" promises: the top of the
// page, step 2 of How it works, the plan example, the first safety promise, the first line of "Every programme
// includes" and the end of the page (app/[lang]/page.tsx; tests/demo-mode.test.ts checks the list positions).
//
// The page asks the database itself and keeps the answer for a minute. So the notes are part of the page from the
// first moment: nothing appears late and moves the page (the top of the page included), and they show without
// JavaScript too. After demo mode is switched on or off, the page follows within a minute or two of the next visit,
// and it is served as usual while it is being remade.
// If the database can't be asked, the notes stay off and the page asks again on the next visit (not a minute later).
// That happened on the deploy of 23 Dec: Vercel's build (in Washington) got no answer in time, while the live site
// (in Mumbai, next to the database) did. So right after a deploy, the second visit has the notes.
// A plain fetch, so the page loads no database library. With no database at all (a build on a laptop): no notes.
import { cacheLife } from "next/cache";

export async function demoPlansOn(): Promise<boolean> {
  "use cache";
  const answer = await askDatabase();
  if (answer === null) {
    cacheLife({ stale: 300, revalidate: 1, expire: 86400 }); // no answer: ask again on the next visit
    return false;
  }
  cacheLife({ stale: 300, revalidate: 60, expire: 86400 }); // asked again at most once a minute; kept a day if no visits
  return answer;
}

// true or false from the database, or null if it could not be asked.
async function askDatabase(): Promise<boolean | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return false;
  try {
    // no-store: Next would otherwise keep its own copy of the answer for 15 minutes (and reuse it in the next build),
    // longer than the minute this function keeps it for.
    const r = await fetch(`${url}/rest/v1/rpc/demo_plans_on`, {
      method: "POST",
      cache: "no-store",
      headers: { apikey: key, "Content-Type": "application/json" },
      body: "{}",
      signal: AbortSignal.timeout(3000),
    });
    if (!r.ok) return null;
    return (await r.json()) === true;
  } catch {
    return null;
  }
}

export function DemoNote({ text }: { text: string }) {
  return (
    <p className="lp-demo-note" role="note">
      {text}
    </p>
  );
}
