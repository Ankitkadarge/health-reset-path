// The picture in the card WhatsApp, LinkedIn and others show when someone shares a link to the site.
// Made once per language at build time, in the landing page's look: the dawn sky, the headline, the phone with
// Saathi's first messages and today's ring. Its words are English on every language: the picture maker cannot shape
// Hindi or Kannada letters correctly, and the card's title and description under the picture are in the page's own
// language anyway (layout.tsx). Fonts: static Anek Latin files in _landing/og, used only here.
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { LANGS } from "@/lib/i18n";

export const alt = "Health Reset Path: a clinician-approved health plan, and Saathi, who checks in with you every day";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Made at build time, one per language, like the pages themselves.
export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

const INK = "#0E2246";
const INK_2 = "#3D4D66";
const NAVY = "#002454";
const ORANGE = "#E2741A";

export default async function Image() {
  // Whole paths written out, so the build can see (and keep) every file this reads.
  const [wide, regular, semi, logo, face] = await Promise.all([
    readFile(join(process.cwd(), "app/[lang]/_landing/og/AnekLatin-Wide-SemiBold.ttf")),
    readFile(join(process.cwd(), "app/[lang]/_landing/og/AnekLatin-Regular.ttf")),
    readFile(join(process.cwd(), "app/[lang]/_landing/og/AnekLatin-SemiBold.ttf")),
    readFile(join(process.cwd(), "public/logo.png"), "base64"),
    readFile(join(process.cwd(), "public/saathi.jpg"), "base64"),
  ]);

  const bubble = (text: string, mine = false) => (
    <div
      style={{
        display: "flex",
        alignSelf: mine ? "flex-end" : "flex-start",
        maxWidth: 250,
        padding: "11px 14px",
        borderRadius: 18,
        borderTopLeftRadius: mine ? 18 : 6,
        borderTopRightRadius: mine ? 6 : 18,
        background: mine ? NAVY : "#FFFFFF",
        color: mine ? "#FFFFFF" : INK,
        fontSize: 17,
        lineHeight: 1.4,
        marginTop: 8,
      }}
    >
      {text}
    </div>
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: "linear-gradient(180deg, #FFD3B3 0%, #FFF5EC 88%)",
          color: INK,
          fontFamily: "Anek",
        }}
      >
        {/* The morning sun behind the phone */}
        <div
          style={{
            position: "absolute",
            left: 600,
            top: 250,
            width: 460,
            height: 460,
            borderRadius: 9999,
            background: "radial-gradient(circle, rgba(255,160,90,0.9) 0%, rgba(255,148,64,0.45) 12%, rgba(255,148,64,0.14) 38%, rgba(255,148,64,0) 68%)",
          }}
        />

        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 690, padding: "60px 0 64px 72px" }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <img src={`data:image/png;base64,${logo}`} width={62} height={62} alt="" />
            <div style={{ display: "flex", marginLeft: 16, fontFamily: "Anek SemiBold", fontSize: 30 }}>Health Reset Path</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontFamily: "Anek Wide", fontSize: 70, lineHeight: 1.03, letterSpacing: -0.8 }}>
              Follow your health plan, one day at a time.
            </div>
            <div style={{ display: "flex", marginTop: 26, fontSize: 28, lineHeight: 1.4, color: INK_2, maxWidth: 560 }}>
              A clinician approves your plan. Saathi checks in every day, in Hindi, English or Kannada.
            </div>
          </div>
        </div>

        {/* The phone, rising from the bottom edge */}
        <div
          style={{
            position: "absolute",
            right: 92,
            top: 64,
            width: 330,
            height: 620,
            display: "flex",
            padding: 10,
            borderRadius: 50,
            background: "linear-gradient(150deg, #26344C, #0A1424 60%)",
            boxShadow: "0 30px 60px rgba(10,20,40,0.35)",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, borderRadius: 41, background: "#EEF3F4", overflow: "hidden" }}>
            <div style={{ display: "flex", alignItems: "center", padding: "26px 18px 14px", background: "#FFFFFF" }}>
                <img src={`data:image/jpeg;base64,${face}`} width={42} height={42} alt="" style={{ borderRadius: 9999 }} />
              <div style={{ display: "flex", flexDirection: "column", marginLeft: 12 }}>
                <div style={{ display: "flex", fontFamily: "Anek SemiBold", fontSize: 19 }}>Saathi</div>
                <div style={{ display: "flex", fontSize: 14, color: "#5B6A80" }}>AI companion</div>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", padding: "8px 12px" }}>
              {bubble("Good morning, Ramesh ji! Today's goal: a 15-minute walk after lunch.")}
              {bubble("Slept well. Medicines taken.", true)}
              {bubble("Vegetable daliya with curd: a great start! One small idea: half a spoon less sugar in your tea.")}
            </div>
          </div>
        </div>

        {/* Today's list, beside the phone */}
        <div
          style={{
            position: "absolute",
            right: 286,
            top: 468,
            display: "flex",
            alignItems: "center",
            padding: "16px 20px",
            borderRadius: 22,
            background: "#FFFFFF",
            boxShadow: "0 16px 36px rgba(14,34,70,0.2)",
          }}
        >
          <svg width="58" height="58" viewBox="0 0 48 48" style={{ transform: "rotate(-90deg)" }}>
            <circle cx="24" cy="24" r="19" fill="none" stroke="#E3EBED" strokeWidth="5.5" />
            <circle cx="24" cy="24" r="19" fill="none" stroke={ORANGE} strokeWidth="5.5" strokeLinecap="round" strokeDasharray="68.2 200" />
          </svg>
          <div style={{ display: "flex", flexDirection: "column", marginLeft: 14 }}>
            <div style={{ display: "flex", fontSize: 15, color: "#5B6A80" }}>Today&apos;s list</div>
            <div style={{ display: "flex", fontFamily: "Anek Wide", fontSize: 24 }}>4 of 7 done</div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Anek", data: regular, style: "normal", weight: 400 },
        { name: "Anek SemiBold", data: semi, style: "normal", weight: 600 },
        { name: "Anek Wide", data: wide, style: "normal", weight: 600 },
      ],
    },
  );
}
