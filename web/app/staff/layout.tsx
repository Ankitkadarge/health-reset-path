// Staff pages: sign-up list, intake, plan drafts and clinician approval.
// Hidden from search engines. Every piece of data is protected by the database
// rules, not by this page: someone who is not on the staff list sees nothing.
import type { Metadata, Viewport } from "next";
import { Amaranth, Source_Sans_3 } from "next/font/google";
import { UpdateCheck } from "../UpdateCheck";
import "../tokens.css";
import "../globals.css";
import "./staff.css";

const amaranth = Amaranth({ subsets: ["latin"], weight: ["400", "700"], variable: "--f-amaranth" });
const source = Source_Sans_3({ subsets: ["latin"], weight: ["400", "600", "800"], variable: "--f-source" });

export const metadata: Metadata = {
  title: "Staff · Health Reset Path",
  robots: { index: false, follow: false },
  // Staff can keep these pages on a home screen as their own app (see manifest.webmanifest/route.ts).
  manifest: "/staff/manifest.webmanifest",
  appleWebApp: { capable: true, title: "HRP Staff", statusBarStyle: "black" },
};

export const viewport: Viewport = { themeColor: "#000000" };

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  // The site's font lists also name the Hindi and Kannada fonts. Staff pages are English only,
  // so those names get plain stand-ins; without them the whole font list would be ignored.
  const indic = { "--f-head": "sans-serif", "--f-head-kn": "sans-serif", "--f-body-hi": "sans-serif", "--f-body-kn": "sans-serif" } as React.CSSProperties;
  return (
    <html lang="en" className={`${amaranth.variable} ${source.variable}`} style={indic}>
      <body className="staff">
        {children}
        {/* Reloads a page left open across an update (see UpdateCheck.tsx). */}
        <UpdateCheck note="The app was just updated. Please try again." />
      </body>
    </html>
  );
}
