import type { ReactNode } from "react";

type Art = { viewBox: string; content: ReactNode };

// Ilustrasi kartu keunggulan (JK-51). Warna di sini bagian dari gambar, bukan token UI.
const arts = {
  seal: {
    viewBox: "0 0 220 220",
    content: (
      <g fill="none" stroke="#ffffff" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="110" cy="110" r="92" strokeWidth="7" />
        <circle cx="110" cy="110" r="74" strokeWidth="3" strokeDasharray="3 9" />
        <path d="m72 112 26 26 52-56" strokeWidth="16" />
      </g>
    ),
  },
  tag: {
    viewBox: "0 0 240 130",
    content: (
      <>
        <path d="M34 6h190a12 12 0 0 1 12 12v88a12 12 0 0 1-12 12H34L4 62Z" fill="#0a0a0a" />
        <circle cx="36" cy="62" r="9" fill="#ffc531" />
        <path d="M70 46h130M70 78h84" stroke="#ffffff" strokeWidth="14" strokeLinecap="round" />
      </>
    ),
  },
  stars: {
    viewBox: "0 0 120 24",
    content: [0, 24, 48, 72, 96].map((x) => (
      <path
        key={x}
        transform={`translate(${x})`}
        d="m12 2 3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.8l-6.3 3.6 1.5-7.1L1.8 9.4 9 8.6Z"
        fill="#ffc531"
      />
    )),
  },
  card: {
    viewBox: "0 0 260 160",
    content: (
      <>
        <rect x="6" y="6" width="220" height="138" rx="18" fill="#0a0a0a" />
        <rect x="6" y="36" width="220" height="24" fill="#dc2626" />
        <rect x="28" y="84" width="46" height="32" rx="6" fill="#ffc531" />
        <path d="M92 100h72" stroke="#ffffff" strokeWidth="10" strokeLinecap="round" />
        <circle cx="220" cy="128" r="28" fill="#1f7a70" />
        <path d="m207 128 9 9 17-19" fill="none" stroke="#ffffff" strokeWidth="7" strokeLinecap="round" />
      </>
    ),
  },
} satisfies Record<string, Art>;

export type ValuePropArtName = keyof typeof arts;

export function ValuePropArt({ name, className }: { name: ValuePropArtName; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox={arts[name].viewBox} className={className}>
      {arts[name].content}
    </svg>
  );
}
