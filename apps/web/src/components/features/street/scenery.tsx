// Hiasan pemandangan beranda, Masuk, dan Daftar (JK-51, JK-53). Warna di sini bagian dari gambar, bukan token UI.
import { cn } from "@/lib/utils/cn";

/** Awan bergeser sekali saat halaman dibuka, lalu diam. */
export function Cloud({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 160 60" className={cn("absolute overflow-visible motion-safe:animate-drift", className)}>
      <path d="M30 52a18 18 0 0 1 2-36 26 26 0 0 1 48-6 20 20 0 0 1 32 12 15 15 0 0 1 14 30Z" fill="#ffffff" />
    </svg>
  );
}

/** Motor kurir: `className` menentukan posisi parkir, animasinya hanya jalan masuk ke posisi itu. */
export function Motorbike({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 130 76" className={cn("absolute motion-safe:animate-ride", className)}>
      <g fill="#0a0a0a" stroke="#d4d4d8" strokeWidth="4">
        <circle cx="26" cy="58" r="14" />
        <circle cx="102" cy="58" r="14" />
      </g>
      <path d="M22 50h46l10-22h14l10 30H86l-8 4H40Z" fill="#dc2626" />
      <path d="M88 28l-6-12h-8" fill="none" stroke="#d4d4d8" strokeWidth="4" />
      <rect x="6" y="20" width="32" height="26" rx="3" fill="#2a9d8f" />
      <path d="M14 33h16" stroke="#ffffff" strokeWidth="5" />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M44 48c-2-16 2-26 12-26l22 0" stroke="#ffffff" strokeWidth="11" />
        <path d="M46 46h20l4 12" stroke="#1d4e89" strokeWidth="10" />
      </g>
      <circle cx="58" cy="10" r="10" fill="#ffc531" />
      <path d="M60 8h9v6h-9Z" fill="#0a0a0a" />
    </svg>
  );
}

/** Jalan beraspal selebar layar. `motorbikeClassName` menentukan posisi horizontal motor, mis. `left-1/3`. */
export function Road({ motorbikeClassName }: { motorbikeClassName: string }) {
  return (
    <div aria-hidden="true" className="relative h-16 border-t-6 border-inverse-muted bg-road md:h-21 md:border-t-8">
      <div className="absolute inset-x-0 bottom-2.5 h-1 bg-[repeating-linear-gradient(90deg,var(--sun)_0_28px,transparent_28px_52px)]" />
      {/* Tepat di atas garis jalan. */}
      <Motorbike className={cn("bottom-4", motorbikeClassName, "w-18 md:w-24")} />
    </div>
  );
}
