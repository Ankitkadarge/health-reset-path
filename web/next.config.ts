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
};

export default nextConfig;
