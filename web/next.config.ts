import { createHash } from "node:crypto";
import path from "node:path";
import type { NextConfig } from "next";

// A short code for this build, new on every deploy, made from Vercel's id for the deploy (or its own address).
// Pages left open across an update compare it with /api/version and reload (app/UpdateCheck.tsx). Only the code is
// shown, never the id. Empty in a build on a laptop: the check is then off.
const deploy = process.env.VERCEL_DEPLOYMENT_ID || process.env.VERCEL_URL || "";
const appVersion = deploy ? createHash("sha256").update(deploy).digest("hex").slice(0, 12) : "";

const nextConfig: NextConfig = {
  // This folder is the website; the parent folder is the planner + Saathi.
  turbopack: { root: path.join(__dirname) },
  // Built into both the pages and /api/version, so the two always match within one deploy.
  env: { APP_VERSION: appVersion },
  cacheComponents: true,
  partialPrefetching: true,
  // The home address opens the English page; visitors switch language at the top.
  redirects() {
    return [
      { source: "/", destination: "/en", permanent: false },
      { source: "/app", destination: "/en/app", permanent: false },
      { source: "/login", destination: "/en/login", permanent: false },
    ];
  },
  // The service worker (Saathi's phone reminders): always checked for a new version, and it may only run its own code.
  headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
};

export default nextConfig;
