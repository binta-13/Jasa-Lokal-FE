import type { ReactNode } from "react";

// Ilustrasi rumah per kategori (JK-51). Warna di sini bagian dari gambar, bukan token UI.
const houses = {
  "kebersihan-rumah": (
    <>
      <path d="M14 108 100 44l86 64Z" fill="#b91c1c" />
      <path d="M34 93h132M55 77h90M77 61h46" stroke="#dc2626" strokeWidth="5" />
      <rect x="28" y="108" width="144" height="132" fill="#2a9d8f" />
      <rect x="28" y="108" width="144" height="10" fill="#1f7a70" />
      <rect x="46" y="136" width="44" height="46" rx="4" fill="#ffffff" />
      <rect x="51" y="141" width="34" height="36" fill="#bfe3fb" />
      <path d="M68 141v36M51 159h34" stroke="#ffffff" strokeWidth="4" />
      <path d="M56 146l6 6m0-6-6 6" stroke="#ffffff" strokeWidth="3" />
      <path d="M112 240v-74a22 22 0 0 1 44 0v74Z" fill="#0f3d38" />
      <circle cx="148" cy="204" r="3" fill="#ffc531" />
      <path d="M20 240 34 170" stroke="#8a5a2b" strokeWidth="5" />
      <path d="M6 240l12-24 16 4-4 20Z" fill="#ffc531" />
      <path d="M60 214h32l-4 26H64Z" fill="#dc2626" />
      <path d="M62 214c0-20 28-20 28 0" fill="none" stroke="#0a0a0a" strokeWidth="3" />
      <circle cx="70" cy="210" r="6" fill="#ffffff" />
      <circle cx="80" cy="207" r="8" fill="#ffffff" />
    </>
  ),
  "servis-ac": (
    <>
      <rect x="22" y="24" width="156" height="216" fill="#ffc531" />
      <rect x="14" y="16" width="172" height="14" fill="#0a0a0a" />
      <rect x="22" y="126" width="156" height="8" fill="#e0a400" />
      <rect x="40" y="50" width="38" height="52" rx="3" fill="#0a0a0a" />
      <rect x="45" y="55" width="28" height="42" fill="#bfe3fb" />
      <g fill="#ffffff" stroke="#0a0a0a" strokeWidth="3">
        <rect x="98" y="54" width="64" height="38" rx="5" />
        <circle cx="120" cy="73" r="12" />
      </g>
      <path d="M120 63v20M110 73h20" stroke="#0a0a0a" strokeWidth="3" />
      <path d="M142 66h12M142 73h12M142 80h12" stroke="#0a0a0a" strokeWidth="3" />
      <g stroke="#ffffff" strokeWidth="4" strokeLinecap="round">
        <path d="M108 104v14M102 108l12 6M114 108l-12 6M146 102v14M140 106l12 6M152 106l-12 6" />
      </g>
      <rect x="40" y="154" width="44" height="86" fill="#dc2626" />
      <circle cx="76" cy="200" r="3" fill="#ffffff" />
      <path d="M112 240 128 92M148 240 156 92M115 214h36M118 186h35M121 158h34M124 130h32" stroke="#8a5a2b" strokeWidth="5" fill="none" />
    </>
  ),
  "perbaikan-rumah": (
    <>
      <path d="M10 112 100 58l90 54Z" fill="#0a0a0a" />
      <rect x="26" y="112" width="148" height="128" fill="#ffffff" />
      <path d="M26 112h86c-6 16 6 24-2 42s8 28-2 46 4 28 0 40H26Z" fill="#dc2626" />
      <rect x="44" y="136" width="42" height="40" rx="3" fill="#ffffff" />
      <rect x="49" y="141" width="32" height="30" fill="#bfe3fb" />
      <rect x="124" y="164" width="36" height="76" fill="#d4d4d8" />
      <circle cx="152" cy="204" r="3" fill="#0a0a0a" />
      <g transform="rotate(14 112 140)">
        <rect x="92" y="118" width="44" height="16" rx="6" fill="#ffc531" />
        <path d="M136 126h8v18h-26v14" fill="none" stroke="#52525b" strokeWidth="4" />
        <rect x="113" y="156" width="10" height="30" rx="4" fill="#0a0a0a" />
      </g>
      <path d="M40 212h34v28H40Z" fill="#a1a1aa" />
      <rect x="37" y="207" width="40" height="8" rx="3" fill="#dc2626" />
      <path d="M48 215v12M60 215v8" stroke="#dc2626" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  elektronik: (
    <>
      <rect x="20" y="60" width="160" height="180" fill="#1d4e89" />
      <rect x="38" y="74" width="124" height="28" rx="4" fill="#ffffff" />
      <path d="M52 88h58M122 88h26" stroke="#1d4e89" strokeWidth="7" strokeLinecap="round" />
      <path d="M10 116h180v26a11 11 0 0 1-22 0 11 11 0 0 1-23 0 11 11 0 0 1-22 0 11 11 0 0 1-23 0 11 11 0 0 1-22 0 11 11 0 0 1-23 0 11 11 0 0 1-22 0 11 11 0 0 1-23 0Z" fill="#ffffff" />
      <g fill="#dc2626">
        <path d="M10 116h23v26a11 11 0 0 1-23 0ZM55 116h23v26a11 11 0 0 1-23 0ZM100 116h23v26a11 11 0 0 1-23 0ZM145 116h23v26a11 11 0 0 1-23 0Z" />
      </g>
      <rect x="34" y="160" width="132" height="80" fill="#0b2a4a" />
      <rect x="42" y="172" width="58" height="38" rx="3" fill="#0a0a0a" />
      <rect x="46" y="176" width="50" height="30" fill="#ffc531" />
      <path d="M46 198l16-12 12 8 10-6 12 10v8H46Z" fill="#dc2626" />
      <path d="M60 218h22" stroke="#a1a1aa" strokeWidth="4" />
      <rect x="112" y="176" width="46" height="64" rx="4" fill="#ffffff" />
      <circle cx="135" cy="212" r="15" fill="#bfe3fb" stroke="#a1a1aa" strokeWidth="4" />
      <path d="M118 184h16" stroke="#a1a1aa" strokeWidth="4" />
      <circle cx="150" cy="184" r="3" fill="#dc2626" />
    </>
  ),
  pindahan: (
    <>
      <path d="M18 92 74 40h52l56 52Z" fill="#b91c1c" />
      <rect x="30" y="92" width="140" height="148" fill="#f7b8a8" />
      <rect x="48" y="112" width="36" height="42" rx="3" fill="#ffffff" />
      <rect x="53" y="117" width="26" height="32" fill="#bfe3fb" />
      <rect x="112" y="112" width="38" height="70" fill="#7f1d1d" />
      <g>
        <rect x="6" y="176" width="112" height="42" fill="#0a0a0a" />
        <rect x="14" y="146" width="40" height="32" fill="#c98b4a" />
        <path d="M34 146v32" stroke="#ffffff" strokeWidth="5" />
        <rect x="58" y="156" width="34" height="22" fill="#e0a868" />
        <path d="M75 156v22" stroke="#ffffff" strokeWidth="4" />
        <path d="M96 178v-30l14-4v34" fill="#2a9d8f" />
        <path d="M118 172h34l26 24v22h-60Z" fill="#dc2626" />
        <path d="M126 180h24l16 16h-40Z" fill="#bfe3fb" />
        <rect x="172" y="202" width="8" height="8" fill="#ffc531" />
        <circle cx="38" cy="222" r="17" fill="#27272a" />
        <circle cx="38" cy="222" r="7" fill="#d4d4d8" />
        <circle cx="146" cy="222" r="17" fill="#27272a" />
        <circle cx="146" cy="222" r="7" fill="#d4d4d8" />
      </g>
    </>
  ),
  taman: (
    <>
      <path d="M8 134 70 88l62 46Z" fill="#0a0a0a" />
      <rect x="18" y="134" width="104" height="106" fill="#ffffff" />
      <rect x="32" y="152" width="34" height="34" rx="3" fill="#0a0a0a" />
      <rect x="36" y="156" width="26" height="26" fill="#bfe3fb" />
      <path d="M80 240v-66h28v66Z" fill="#ffc531" />
      <path d="M152 240V120" stroke="#8a5a2b" strokeWidth="12" />
      <circle cx="152" cy="86" r="46" fill="#2f855a" />
      <circle cx="124" cy="112" r="26" fill="#2f855a" />
      <circle cx="176" cy="114" r="24" fill="#276749" />
      <circle cx="140" cy="70" r="5" fill="#dc2626" />
      <circle cx="166" cy="84" r="5" fill="#dc2626" />
      <circle cx="130" cy="104" r="5" fill="#dc2626" />
      <circle cx="178" cy="112" r="5" fill="#dc2626" />
      <path d="M28 240l3-22h30l3 22Z" fill="#dc2626" />
      <path d="M46 218c-14-6-16-18-14-24 10 2 14 10 14 24 0-16 4-24 14-28 3 12-4 24-14 28Z" fill="#2f855a" />
      <path d="M118 240c-2-16 6-20 14-18 4-10 20-10 24 0 10-4 20 2 18 18Z" fill="#38a169" />
    </>
  ),
} satisfies Record<string, ReactNode>;

/** Slug kategori yang punya gambar rumah; kategori beranda dibatasi ke daftar ini saat typecheck. */
export type HouseSlug = keyof typeof houses;

export function HouseIllustration({ slug, className }: { slug: HouseSlug; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 200 240" className={className}>
      {houses[slug]}
    </svg>
  );
}
