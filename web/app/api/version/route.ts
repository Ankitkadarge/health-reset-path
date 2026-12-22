// Which version of the app is live. A page left open across an update asks this when the app comes back on screen,
// and reloads if its own version is older (app/UpdateCheck.tsx). Both come from next.config.ts at build time, so they
// only differ after a new deploy. No database.
// Each ask is noted in the server log in one line, so a check on a real phone can be seen working: whether the page
// was up to date, what made it ask and the kind of device. Nothing that says who the person is.
import { connection } from "next/server";

const WHY = new Set(["shown", "focus", "restored", "woke"]);

export async function GET(req: Request) {
  await connection(); // answered on each request, not once at build time, so that each ask is noted
  const live = process.env.APP_VERSION ?? "";
  const q = new URL(req.url).searchParams;
  const from = q.get("from");
  if (from) {
    const why = q.get("why") ?? "";
    const ua = req.headers.get("user-agent") ?? "";
    const device = /iPhone|iPod/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : "computer or other";
    const where = q.get("app") === "1" ? "home-screen app" : "browser";
    const page = from === live ? "up to date" : /^[0-9a-f]{12}$/.test(from) ? `older page ${from}, live is ${live}` : "older page";
    console.log(`Update check (${device}, ${where}, after: ${WHY.has(why) ? why : "?"}): ${page}`);
  }
  return Response.json({ version: live }, { headers: { "Cache-Control": "no-store" } });
}
