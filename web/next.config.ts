import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // This folder is the website; the parent folder is the planner + Saathi.
  turbopack: { root: path.join(__dirname) },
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
