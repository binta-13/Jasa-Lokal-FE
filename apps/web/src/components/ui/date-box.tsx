import { formatDateParts } from "@/lib/utils/format";

/**
 * Kotak tanggal seperti kalender sobek. Hanya hiasan: tanggal lengkapnya wajib ada sebagai teks di
 * dekatnya. Tidak tampil bila `iso` tidak valid.
 */
export function DateBox({ iso }: { iso: string }) {
  const parts = formatDateParts(iso);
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
