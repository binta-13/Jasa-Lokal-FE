const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

/** 75000 -> "Rp 75.000" (spasi dinormalisasi agar konsisten antar runtime). */
export function formatRupiah(value: number): string {
  return rupiah.format(value).replace(/\s/g, " ");
}

/**
 * "2026-12-23T03:00:00Z" -> "Rabu, 23 Desember 2026 pukul 10.00 WIB" (zona browser, atau
 * `timeZone` bila diberikan). ISO yang tidak valid dikembalikan apa adanya.
 */
export function formatDateTime(iso: string, timeZone?: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
    timeZone,
  })
    .format(date)
    .replace(/\s/g, " ");
}

/**
 * Bagian tanggal untuk kotak kalender: { weekday: "Rabu", day: "23", month: "Des" }. Zona waktunya
 * sama dengan `formatDateTime` agar keduanya tidak berbeda hari. ISO tidak valid menghasilkan null.
 */
export function formatDateParts(iso: string, timeZone?: string): { weekday: string; day: string; month: string } | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("id-ID", { ...options, timeZone }).format(date);
  return { weekday: part({ weekday: "long" }), day: part({ day: "numeric" }), month: part({ month: "short" }) };
}

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

/** "2026-12-23T03:00:00Z" -> "23 Desember 2026". Selalu WIB agar hasil SSR dan browser sama. */
export function formatDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : dateFormat.format(date);
}

const ratingFormat = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** 4.55 -> "4,6". Dibulatkan dulu karena 4.55 tersimpan sebagai 4.5499… (toFixed memberi 4.5). */
export function formatRating(value: number): string {
  return ratingFormat.format(Math.round(value * 10) / 10);
}

/** Merapikan spasi lalu memotong di batas kata, untuk meta description. */
export function truncate(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max / 2 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}
