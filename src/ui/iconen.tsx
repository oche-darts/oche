// Kleine pictogrammen uit het ontwerp (lijntekeningen, 24x24).
const basis = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

export const IcoSpelers = ({ grootte = 22 }: { grootte?: number }) => (
  <svg {...basis} width={grootte} height={grootte}>
    <circle cx="9" cy="8" r="3.2" />
    <path d="M3 19c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" />
    <circle cx="17" cy="9" r="2.5" />
    <path d="M17 14c2.6 0 4.5 1.8 4.5 4.5" />
  </svg>
);
export const IcoStatistieken = ({ grootte = 22 }: { grootte?: number }) => (
  <svg {...basis} width={grootte} height={grootte}>
    <path d="M4 20V10" />
    <path d="M10 20V4" />
    <path d="M16 20v-7" />
    <path d="M21 20H3" />
  </svg>
);
export const IcoInstellingen = ({ grootte = 22 }: { grootte?: number }) => (
  <svg {...basis} width={grootte} height={grootte}>
    <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);
export const IcoDoel = ({ grootte = 24 }: { grootte?: number }) => (
  <svg {...basis} width={grootte} height={grootte}>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="5" />
    <circle cx="12" cy="12" r="1.2" />
  </svg>
);
export const IcoTerug = ({ grootte = 20 }: { grootte?: number }) => (
  <svg {...basis} width={grootte} height={grootte}>
    <path d="M15 5l-7 7 7 7" />
  </svg>
);
export const IcoVerder = ({ grootte = 20 }: { grootte?: number }) => (
  <svg {...basis} width={grootte} height={grootte}>
    <path d="M9 5l7 7-7 7" />
  </svg>
);
export const IcoVinkje = ({ grootte = 18 }: { grootte?: number }) => (
  <svg {...basis} width={grootte} height={grootte} strokeWidth={3}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);
export const IcoAfspelen = ({ grootte = 16 }: { grootte?: number }) => (
  <svg {...basis} width={grootte} height={grootte} fill="currentColor" strokeWidth={1}>
    <path d="M8 5v14l11-7z" />
  </svg>
);
export const IcoGeluid = ({ grootte = 18 }: { grootte?: number }) => (
  <svg {...basis} width={grootte} height={grootte}>
    <path d="M11 5L6 9H3v6h3l5 4z" />
    <path d="M15.5 8.5a5 5 0 010 7" />
  </svg>
);
export const IcoPotlood = ({ grootte = 18 }: { grootte?: number }) => (
  <svg {...basis} width={grootte} height={grootte}>
    <path d="M4 20l1-4L16.5 4.5a2 2 0 012.8 0l.2.2a2 2 0 010 2.8L8 19z" />
  </svg>
);
export const IcoKlok = ({ grootte = 18 }: { grootte?: number }) => (
  <svg {...basis} width={grootte} height={grootte}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);
export const IcoMap = ({ grootte = 22 }: { grootte?: number }) => (
  <svg {...basis} width={grootte} height={grootte}>
    <path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
  </svg>
);
export const IcoDownload = ({ grootte = 18 }: { grootte?: number }) => (
  <svg {...basis} width={grootte} height={grootte}>
    <path d="M12 4v11" />
    <path d="M7 11l5 5 5-5" />
    <path d="M5 20h14" />
  </svg>
);
export const IcoVernieuw = ({ grootte = 20 }: { grootte?: number }) => (
  <svg {...basis} width={grootte} height={grootte}>
    <path d="M20 12a8 8 0 11-2.3-5.7" />
    <path d="M20 4v5h-5" />
  </svg>
);
export const IcoOmhoog = ({ grootte = 18 }: { grootte?: number }) => (
  <svg {...basis} width={grootte} height={grootte}>
    <path d="M6 15l6-6 6 6" />
  </svg>
);
export const IcoOmlaag = ({ grootte = 18 }: { grootte?: number }) => (
  <svg {...basis} width={grootte} height={grootte}>
    <path d="M6 9l6 6 6-6" />
  </svg>
);
export const IcoArchief = ({ grootte = 18 }: { grootte?: number }) => (
  <svg {...basis} width={grootte} height={grootte}>
    <rect x="3" y="4" width="18" height="4" rx="1" />
    <path d="M5 8v11h14V8" />
    <path d="M10 12h4" />
  </svg>
);
export const IcoWissel = ({ grootte = 18 }: { grootte?: number }) => (
  <svg {...basis} width={grootte} height={grootte}>
    <path d="M4 8h14l-3-3" />
    <path d="M20 16H6l3 3" />
  </svg>
);
export const IcoAanpassen = ({ grootte = 18 }: { grootte?: number }) => (
  <svg {...basis} width={grootte} height={grootte}>
    <path d="M4 7h10" />
    <path d="M18 7h2" />
    <circle cx="16" cy="7" r="2" />
    <path d="M4 17h2" />
    <path d="M10 17h10" />
    <circle cx="8" cy="17" r="2" />
  </svg>
);
export const IcoTeamPlus = ({ grootte = 22 }: { grootte?: number }) => <IcoSpelers grootte={grootte} />;
