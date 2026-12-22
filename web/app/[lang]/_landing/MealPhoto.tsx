// The meal photo in the example chat, drawn from above: a North Indian breakfast (vegetable daliya, a katori of curd,
// a cup of tea) or a South Indian one (two ragi dosas on a banana leaf, coconut chutney, filter coffee).
// Drawn by hand as shapes so the page loads no photo. The words for screen readers come from `alt`.

// Small pieces scattered on the daliya and the dosas: [x, y, size]. Fixed, so every render draws the same plate.
const PEAS: [number, number][] = [[54, 58], [80, 50], [92, 76], [64, 88], [46, 78], [76, 70], [98, 60]];
const CARROT: [number, number, number][] = [[62, 52, 12], [88, 64, -18], [56, 72, 30], [80, 88, 8], [70, 62, -8]];
const GRAIN: [number, number][] = [[50, 66], [58, 82], [70, 52], [86, 56], [94, 68], [74, 80], [66, 94], [84, 80], [60, 62], [78, 60]];
const LACE: [number, number][] = [[64, 70], [78, 62], [88, 82], [70, 88], [96, 70], [104, 92], [118, 76], [124, 94], [110, 104]];

export function MealPhoto({ kind, alt }: { kind: "north" | "south"; alt: string }) {
  return (
    <svg className="lp-meal" viewBox="0 0 200 140" role="img" aria-label={alt}>
      <defs>
        <filter id={`lp-meal-shadow-${kind}`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="1.5" dy="3" stdDeviation="2.6" floodColor="#4a2c10" floodOpacity="0.2" />
        </filter>
        <radialGradient id={`lp-meal-steel-${kind}`} cx="40%" cy="35%" r="75%">
          <stop offset="0" stopColor="#F4F6F7" />
          <stop offset="0.55" stopColor="#C9D1D6" />
          <stop offset="1" stopColor="#9AA6AE" />
        </radialGradient>
        <radialGradient id={`lp-meal-light-${kind}`} cx="30%" cy="20%" r="90%">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>
      {kind === "north" ? <North /> : <South />}
      {/* Soft window light across the whole photo */}
      <rect width="200" height="140" fill={`url(#lp-meal-light-${kind})`} />
    </svg>
  );
}

function North() {
  const shadow = "url(#lp-meal-shadow-north)";
  const steel = "url(#lp-meal-steel-north)";
  return (
    <>
      {/* Table: warm wood with a few long grain lines */}
      <rect width="200" height="140" fill="#D9B48A" />
      <path d="M0 22 C60 18 120 28 200 20 M0 61 C70 57 130 66 200 59 M0 104 C50 100 140 110 200 102" stroke="#C99E72" strokeWidth="1.2" fill="none" opacity="0.7" />
      {/* Cloth under the bowl */}
      <rect x="18" y="14" width="118" height="116" rx="6" fill="#F3EEE4" transform="rotate(-6 77 72)" />
      <path d="M30 22 L134 12 M24 40 L136 30" stroke="#E3D7C3" strokeWidth="2" transform="rotate(-6 77 72)" opacity="0.6" />
      {/* Bowl of vegetable daliya */}
      <g filter={shadow}>
        <circle cx="74" cy="72" r="45" fill="#FBFAF7" />
      </g>
      <circle cx="74" cy="72" r="45" fill="none" stroke="#E7E1D6" strokeWidth="1.5" />
      <circle cx="74" cy="72" r="37" fill="#E4C287" />
      <circle cx="74" cy="72" r="37" fill="none" stroke="#D2AC6C" strokeWidth="2" opacity="0.6" />
      {GRAIN.map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="2.4" ry="1.4" fill="#C9A060" opacity="0.75" transform={`rotate(${i * 37} ${x} ${y})`} />
      ))}
      {CARROT.map(([x, y, r], i) => (
        <rect key={i} x={x - 2.6} y={y - 2.6} width="5.2" height="5.2" rx="1.2" fill="#EC7F33" transform={`rotate(${r} ${x} ${y})`} />
      ))}
      {PEAS.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2.9" fill="#6FAE3E" stroke="#5A9530" strokeWidth="0.6" />
      ))}
      {/* Coriander leaves on top */}
      <path d="M70 66 q4 -6 9 -2 q-3 6 -9 2z M82 74 q5 -4 8 1 q-5 4 -8 -1z" fill="#3F8A3A" />
      {/* Steel spoon resting in the bowl */}
      <path d="M100 96 L132 122" stroke="#AEB8BF" strokeWidth="4.2" strokeLinecap="round" />
      <ellipse cx="94" cy="90" rx="8" ry="5.5" fill={steel} transform="rotate(40 94 90)" />
      {/* Katori of curd */}
      <g filter={shadow}>
        <circle cx="160" cy="40" r="25" fill={steel} />
      </g>
      <circle cx="160" cy="40" r="20.5" fill="#FDFCF8" />
      <path d="M151 37 q9 -7 17 1 q-7 6 -15 2" fill="none" stroke="#ECE7DA" strokeWidth="2" strokeLinecap="round" />
      {/* Cup of tea on a saucer */}
      <g filter={shadow}>
        <circle cx="158" cy="104" r="25" fill="#F7F4EE" />
      </g>
      <circle cx="158" cy="104" r="25" fill="none" stroke="#E6E0D4" strokeWidth="1.2" />
      <rect x="176" y="99" width="15" height="9" rx="4.5" fill="#FFFFFF" stroke="#E6E0D4" strokeWidth="1" />
      <circle cx="158" cy="104" r="16.5" fill="#FFFFFF" stroke="#E6E0D4" strokeWidth="1" />
      <circle cx="158" cy="104" r="12.5" fill="#B6763F" />
      <circle cx="158" cy="104" r="12.5" fill="none" stroke="#CB955F" strokeWidth="2" />
      <ellipse cx="154" cy="100" rx="4" ry="2" fill="#D9A877" opacity="0.6" />
    </>
  );
}

function South() {
  const shadow = "url(#lp-meal-shadow-south)";
  const steel = "url(#lp-meal-steel-south)";
  return (
    <>
      {/* Table: dark stone */}
      <rect width="200" height="140" fill="#5B4A3D" />
      <path d="M0 30 C70 24 120 40 200 28 M0 118 C80 112 140 124 200 114" stroke="#6A584A" strokeWidth="1.4" fill="none" />
      {/* Banana leaf */}
      <g filter={shadow}>
        <path d="M6 112 C20 52 80 18 150 16 C138 60 92 116 22 130 Z" fill="#4E9A3C" />
      </g>
      <path d="M14 122 C50 88 96 50 146 20" stroke="#8CC46A" strokeWidth="1.6" fill="none" />
      <path d="M40 100 L28 76 M62 82 L54 54 M86 64 L84 38 M110 46 L112 26 M52 96 L74 112 M74 76 L98 92 M98 58 L120 72" stroke="#6BB04F" strokeWidth="1" opacity="0.75" />
      {/* Two folded ragi dosas */}
      <g filter={shadow}>
        <path d="M44 96 C46 66 72 48 104 52 C96 74 74 92 44 96 Z" fill="#7E4B2C" />
        <path d="M66 110 C72 80 100 64 130 70 C120 92 98 108 66 110 Z" fill="#8A5634" />
      </g>
      <path d="M44 96 C46 66 72 48 104 52" fill="none" stroke="#A9714A" strokeWidth="2" />
      <path d="M66 110 C72 80 100 64 130 70" fill="none" stroke="#B37A50" strokeWidth="2" />
      {LACE.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.8 : 1.2} fill="#A26A43" opacity="0.8" />
      ))}
      {/* Coconut chutney in a steel katori */}
      <g filter={shadow}>
        <circle cx="152" cy="60" r="21" fill={steel} />
      </g>
      <circle cx="152" cy="60" r="17" fill="#F2EEDC" />
      <circle cx="146" cy="56" r="1.4" fill="#2E241C" />
      <circle cx="156" cy="53" r="1.2" fill="#2E241C" />
      <circle cx="158" cy="64" r="1.3" fill="#2E241C" />
      <circle cx="149" cy="65" r="1.1" fill="#2E241C" />
      <path d="M150 58 q5 -6 10 -1 q-5 5 -10 1z" fill="#3E8D36" />
      <circle cx="143" cy="62" r="1.6" fill="#E05A2A" />
      {/* Filter coffee: steel dabarah and tumbler, seen from above */}
      <g filter={shadow}>
        <circle cx="160" cy="110" r="22" fill={steel} />
      </g>
      <circle cx="160" cy="110" r="17" fill="#B4BEC5" />
      <circle cx="160" cy="110" r="13" fill={steel} />
      <circle cx="160" cy="110" r="10" fill="#8B5A2E" />
      <circle cx="160" cy="110" r="7" fill="#C89A63" />
      <circle cx="158" cy="108" r="2.6" fill="#E2C298" opacity="0.8" />
    </>
  );
}
