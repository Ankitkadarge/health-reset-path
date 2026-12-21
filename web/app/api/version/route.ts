// Which version of the app is live. A page left open across an update asks this when the app comes back on screen,
// and reloads if its own version is older (app/UpdateCheck.tsx). Both come from next.config.ts at build time, so they
// only differ after a new deploy. Built once per deploy: no database, nothing personal.
export function GET() {
  return Response.json({ version: process.env.APP_VERSION ?? "" }, { headers: { "Cache-Control": "no-store" } });
}
