import { formatDateParts } from "@/lib/utils/format";

/**
 * Kotak tanggal seperti kalender sobek. Hanya hiasan: tanggal lengkapnya wajib ada sebagai teks di
 * dekatnya. Bila `iso` tidak valid, kotak tidak tampil, atau tanpa tanggal bila `placeholder` (tinggi
 * tempatnya tetap saat tanggal dipilih).
 */
export function DateBox({ iso, placeholder = false }: { iso: string; placeholder?: boolean }) {
  const parts = formatDateParts(iso) ?? (placeholder ? { weekday: "Hari", day: "?", month: "Bulan" } : null);
  if (!parts) return null;
  return (
    <div
      aria-hidden="true"
      className="w-17.5 shrink-0 self-start overflow-hidden rounded-2xl border-2 border-foreground bg-background text-center text-xs font-bold md:w-21"
    >
      <p className="bg-primary py-1 text-primary-foreground">{parts.weekday}</p>
      <p className="pt-1 text-3xl leading-none font-extrabold tracking-tighter md:text-4xl">{parts.day}</p>
      <p className="pt-0.5 pb-1.5">{parts.month}</p>
    </div>
  );
}
