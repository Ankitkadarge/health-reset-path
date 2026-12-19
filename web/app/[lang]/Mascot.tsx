// Saathi, drawn as a friendly woman in a green saree with a turmeric border,
// holding her phone. Deliberately no medical uniform: Saathi is a companion,
// not a nurse or doctor (CLAUDE.md safety rule 3).

// Colours come from the design tokens (web/app/tokens.css).
const C = {
  skin: "var(--mascot-skin)",
  skinShade: "var(--mascot-skin-shade)",
  hair: "var(--mascot-hair)",
  saree: "var(--petrol-dark)",
  sareeDark: "var(--petrol)",
  border: "var(--orange)",
  blouse: "var(--orange-50)",
  ink: "var(--gray-90)",
  screen: "var(--gray-7)",
  bindi: "var(--red)",
  lip: "var(--mascot-lip)",
  blush: "var(--mascot-blush)",
  white: "var(--white)",
};

function Face({ cx, cy, s }: { cx: number; cy: number; s: number }) {
  // A face centred on (cx, cy), scaled by s.
  return (
    <g transform={`translate(${cx} ${cy}) scale(${s})`}>
      <ellipse cx="0" cy="0" rx="10" ry="11.5" fill={C.skin} />
      {/* hair with a centre parting */}
      <path d="M-10.4 1C-11 -9 -5 -13.2 0 -13.2S11 -9 10.4 1C9.4 -4 6 -8.2 0 -8.8C-6 -8.2 -9.4 -4 -10.4 1Z" fill={C.hair} />
      <circle cx="0" cy="-5.6" r="1.05" fill={C.bindi} />
      {/* eyes: gentle closed-smile arcs */}
      <path d="M-5.6 0.6Q-4 -0.9 -2.4 0.6M2.4 0.6Q4 -0.9 5.6 0.6" stroke={C.hair} strokeWidth="1.1" fill="none" strokeLinecap="round" />
      <path d="M-3.2 5Q0 7.6 3.2 5" stroke={C.lip} strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <circle cx="-6.6" cy="3.4" r="1.6" fill={C.blush} opacity="0.6" />
      <circle cx="6.6" cy="3.4" r="1.6" fill={C.blush} opacity="0.6" />
      {/* jhumka earrings */}
      <circle cx="-10.2" cy="3.2" r="1.3" fill={C.border} />
      <circle cx="10.2" cy="3.2" r="1.3" fill={C.border} />
    </g>
  );
}

// Small round portrait for the chat header.
export function SaathiAvatar({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <clipPath id="saathi-avatar-clip">
          <circle cx="32" cy="32" r="32" />
        </clipPath>
      </defs>
      <g clipPath="url(#saathi-avatar-clip)">
        <rect width="64" height="64" fill={C.screen} />
        {/* hair back and bun */}
        <ellipse cx="32" cy="27" rx="13.5" ry="14" fill={C.hair} />
        <circle cx="44" cy="17" r="5.5" fill={C.hair} />
        <rect x="28.5" y="35" width="7" height="9" fill={C.skinShade} />
        {/* blouse shoulders */}
        <path d="M10 64C10 50 19 43 32 43S54 50 54 64Z" fill={C.blouse} />
        {/* pallu over the left shoulder, with its border */}
        <path d="M36 42.5C45 44 52 51 54.5 64H30C32 56 33.5 48 36 42.5Z" fill={C.saree} />
        <path d="M36 42.5C33.5 48 32 56 30 64" stroke={C.border} strokeWidth="2.4" fill="none" />
        <Face cx={32} cy={28} s={1} />
      </g>
    </svg>
  );
}

// Half-figure holding a phone, for beside the chat.
export function SaathiFigure({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 160 200" aria-hidden="true">
      {/* hair back and bun */}
      <ellipse cx="80" cy="58" rx="30" ry="31" fill={C.hair} />
      <circle cx="106" cy="36" r="12" fill={C.hair} />
      <path d="M100 30q6 -4 12 0" stroke={C.border} strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* neck */}
      <rect x="72" y="78" width="16" height="22" fill={C.skinShade} />
      {/* blouse */}
      <path d="M24 200C24 140 46 104 80 100C114 104 136 140 136 200Z" fill={C.blouse} />
      {/* saree body */}
      <path d="M28 200C30 170 40 148 56 136L120 124C130 146 136 172 136 200Z" fill={C.saree} />
      {/* pallu over the left shoulder */}
      <path d="M90 100C112 104 128 120 134 146L136 200H110C110 160 102 126 86 104Z" fill={C.sareeDark} />
      <path d="M86 104C102 126 110 160 110 200" stroke={C.border} strokeWidth="5" fill="none" />
      <path d="M56 136L120 124" stroke={C.border} strokeWidth="4" fill="none" />
      {/* right arm raised, holding the phone */}
      <path d="M44 128C34 150 36 172 52 172L76 158" stroke={C.skin} strokeWidth="15" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M38 122C34 128 33 134 34 140L50 136C50 128 48 124 44 120Z" fill={C.blouse} />
      {/* phone */}
      <g transform="rotate(-12 84 146)">
        <rect x="72" y="124" width="26" height="44" rx="5" fill={C.ink} />
        <rect x="75" y="129" width="20" height="33" rx="2.5" fill={C.screen} />
        <rect x="77" y="132" width="12" height="5" rx="2.5" fill={C.white} />
        <rect x="81" y="140" width="12" height="5" rx="2.5" fill={C.saree} opacity="0.55" />
        <rect x="77" y="148" width="10" height="5" rx="2.5" fill={C.white} />
      </g>
      {/* fingers over the phone edge */}
      <ellipse cx="76" cy="156" rx="7" ry="8" fill={C.skin} />
      <Face cx={80} cy={58} s={2.2} />
    </svg>
  );
}
