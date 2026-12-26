/**
 * Custom vector illustrations crafted to match the approved Momentum light theme.
 */

export function HeroLandscapeIllustration({ className = 'w-full h-full' }) {
  return (
    <svg
      viewBox="0 0 320 140"
      fill="none"
      preserveAspectRatio="xMaxYMax slice"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="heroSky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFF0E6" stopOpacity="0" />
          <stop offset="100%" stopColor="#D8F4E9" stopOpacity="0.65" />
        </linearGradient>
        <linearGradient id="hillBack" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9EDFC3" />
          <stop offset="100%" stopColor="#6DC8A2" />
        </linearGradient>
        <linearGradient id="hillMid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#46B88D" />
          <stop offset="100%" stopColor="#078B65" />
        </linearGradient>
        <linearGradient id="hillFront" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#078B65" />
          <stop offset="100%" stopColor="#086747" />
        </linearGradient>
      </defs>

      <rect width="320" height="140" fill="url(#heroSky)" />

      {/* Soft distant sun */}
      <circle cx="242" cy="40" r="18" fill="#FFE2C8" opacity="0.9" />

      {/* Back hill */}
      <path d="M90 140 Q165 62 248 92 T320 72 L320 140 Z" fill="url(#hillBack)" opacity="0.7" />

      {/* Mid rolling hills */}
      <path d="M125 140 Q205 68 278 46 Q300 40 320 50 L320 140 Z" fill="url(#hillMid)" />

      {/* Front left gentle slope */}
      <path d="M72 140 Q150 96 232 124 L268 140 Z" fill="url(#hillFront)" opacity="0.88" />

      {/* Winding golden path to the summit */}
      <path
        d="M214 140 C222 122 254 114 238 96 C226 82 268 74 275 56"
        stroke="#F6D5A8"
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
        opacity="0.95"
      />

      {/* Tiny coral flag at summit */}
      <line x1="276" y1="54" x2="276" y2="27" stroke="#172238" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M276 28 L292 33 L276 38 Z" fill="#FF704F" />

      {/* Subtle sparkles */}
      <path d="M206 32 L208 37 L213 39 L208 41 L206 46 L204 41 L199 39 L204 37 Z" fill="#FFFFFF" opacity="0.75" />
    </svg>
  );
}

export function SidebarHillsIllustration({ className = 'w-full h-32' }) {
  return (
    <svg
      viewBox="0 0 220 120"
      fill="none"
      preserveAspectRatio="xMidYMax slice"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sunGlow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE1B8" />
          <stop offset="100%" stopColor="#FFD29D" stopOpacity="0.6" />
        </linearGradient>
        <linearGradient id="sideHill1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#B8EBD6" />
          <stop offset="100%" stopColor="#8FD8BA" />
        </linearGradient>
        <linearGradient id="sideHill2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#65C79F" />
          <stop offset="100%" stopColor="#3DA880" />
        </linearGradient>
      </defs>

      <circle cx="122" cy="40" r="19" fill="url(#sunGlow)" opacity="0.85" />
      <path d="M0 90 Q62 46 132 76 T220 66 L220 120 L0 120 Z" fill="url(#sideHill1)" opacity="0.8" />
      <path d="M0 102 Q74 62 152 94 T220 82 L220 120 L0 120 Z" fill="url(#sideHill2)" opacity="0.82" />
      <path d="M0 112 Q88 86 172 110 T220 98 L220 120 L0 120 Z" fill="#078B65" opacity="0.25" />
    </svg>
  );
}

export function StackedBooksIllustration({ className = 'w-20 h-16' }) {
  return (
    <svg viewBox="0 0 96 76" fill="none" className={className} aria-hidden="true">
      {/* Bottom book (mint) */}
      <rect x="16" y="48" width="66" height="16" rx="3" fill="#078B65" />
      <rect x="20" y="51" width="58" height="10" rx="1.5" fill="#F6FBF8" />
      <rect x="16" y="48" width="9" height="16" rx="2.5" fill="#086747" />
      {/* Middle book (soft lavender/blue) */}
      <rect x="10" y="31" width="64" height="16" rx="3" fill="#8B7CE8" />
      <rect x="14" y="34" width="56" height="10" rx="1.5" fill="#F5F3FF" />
      <rect x="10" y="31" width="9" height="16" rx="2.5" fill="#6F5EDB" />
      {/* Top book (coral/peach) */}
      <rect x="22" y="15" width="56" height="15" rx="3" fill="#FF704F" />
      <rect x="26" y="18" width="48" height="9" rx="1.5" fill="#FFF7F2" />
      <rect x="22" y="15" width="8" height="15" rx="2.5" fill="#E65838" />
    </svg>
  );
}
