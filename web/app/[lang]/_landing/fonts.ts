// The landing page's typeface: Anek Latin by Ek Type (Mumbai), SIL Open Font License 1.1 (web/THIRD_PARTY_NOTICES.md).
// AnekLatin-landing.woff2 is Google Fonts' variable Anek Latin, trimmed to what this page uses: widths 100 to 122,
// weights 400 to 650, and the Latin characters the page can show (plus the non-breaking hyphen, drawn as a hyphen).
// That makes it 59 KB instead of 104 KB. To remake it, see the note at the end of this file.
// Anek has no Hindi or Kannada letters here; those come from the Baloo (headings) and Noto (text) fonts the layout
// already loads (landing.css, --lp-font), because Anek's own Hindi and Kannada files are 250 to 700 KB.
import localFont from "next/font/local";

export const anek = localFont({
  src: "./AnekLatin-landing.woff2",
  weight: "400 650",
  variable: "--f-anek",
  display: "swap",
  declarations: [{ prop: "font-stretch", value: "100% 122%" }],
});

// To remake the file (Python, fontTools 4.69 with brotli), from Google Fonts' "Anek Latin" latin woff2 (wdth 75-125):
//   font = instancer.instantiateVariableFont(TTFont(src), {"wdth": (100, 122), "wght": (400, 650)})
//   map U+2011 to the hyphen glyph, then subset.Subsetter (flavor woff2, name_IDs "*", layout features
//   kern liga calt ccmp locl mark mkmk tnum lnum pnum case) to U+0020-007E, U+00A0-00FF, U+2010-2014,
//   U+2018-201E, U+2022, U+2026, U+20B9, U+2122, U+2212.
