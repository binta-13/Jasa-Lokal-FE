import { z } from "zod";

import type { CreateOrderInput } from "@/lib/api/order";

// SEMENTARA: aturan disalin dari validasi BE (order-service, commit 8e74cd4). Pindahkan ke
// packages/contracts saat JK-04. Panjang dicek setelah trim agar sejalan dengan yang dikirim.

/** Jeda minimum dari sekarang ke jadwal. 0 = asal setelah waktu sekarang (sama dengan BE). */
export const MIN_LEAD_MINUTES = 0;
export const ADDRESS_MIN = 5;
export const ADDRESS_MAX = 500;
export const NOTES_MAX = 1000;

// Nilai <input type="datetime-local">: "YYYY-MM-DDTHH:mm", detik opsional.
const DATETIME_LOCAL = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;

/**
 * "2026-12-23T10:00" (waktu lokal browser) -> Date, atau null bila tidak valid. Komponen dicek
 * ulang karena Date menggeser tanggal mustahil (30 Februari jadi 2 Maret) tanpa error.
 */
export function parseLocalDateTime(value: string): Date | null {
  const match = DATETIME_LOCAL.exec(value);
  if (!match) return null;
  const [year = NaN, month = NaN, day = NaN, hour = NaN, minute = NaN] = match.slice(1, 6).map(Number);
  // Detik opsional: grup kosong (undefined) berarti 0.
  const second = match[6] === undefined ? 0 : Number(match[6]);
  const date = new Date(year, month - 1, day, hour, minute, second);
  const sameFields =
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day &&
    date.getHours() === hour &&
    date.getMinutes() === minute;
  return sameFields ? date : null;
}

const MINUTE_MS = 60_000;

/**
 * Jadwal paling awal yang diterima: menit penuh pertama SETELAH sekarang + jeda. BE menolak
 * jadwal yang tidak lebih besar dari waktu server, jadi menit yang sedang berjalan ditolak.
 */
export function earliestSchedule(now: Date = new Date()): Date {
  const threshold = now.getTime() + MIN_LEAD_MINUTES * MINUTE_MS;
  return new Date(Math.floor(threshold / MINUTE_MS) * MINUTE_MS + MINUTE_MS);
}

const pad = (value: number) => String(value).padStart(2, "0");

/** Nilai atribut `min` untuk datetime-local, dalam waktu lokal browser. */
export function minScheduleValue(now: Date = new Date()): string {
  const date = earliestSchedule(now);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const pastScheduleMessage =
  MIN_LEAD_MINUTES > 0
    ? `Jadwal paling cepat ${MIN_LEAD_MINUTES} menit dari sekarang. Pilih tanggal dan jam lain.`
    : "Jadwal harus setelah waktu sekarang. Pilih tanggal dan jam lain.";

export const orderFormSchema = z.object({
  // Satu pesan per kondisi (superRefine), bukan beberapa refine yang menumpuk.
  scheduledAt: z.string().superRefine((value, ctx) => {
    if (!value) {
      ctx.addIssue({ code: "custom", message: "Pilih tanggal dan jam layanan." });
      return;
    }
    const date = parseLocalDateTime(value);
    if (!date) {
      ctx.addIssue({ code: "custom", message: "Format tanggal dan jam tidak valid." });
      return;
    }
    // Dicek saat validasi (bukan saat schema dibuat) agar "sekarang" selalu terbaru.
    if (date.getTime() < earliestSchedule().getTime()) {
      ctx.addIssue({ code: "custom", message: pastScheduleMessage });
    }
  }),
  address: z
    .string()
    .trim()
    .min(ADDRESS_MIN, `Alamat minimal ${ADDRESS_MIN} karakter.`)
    .max(ADDRESS_MAX, `Alamat maksimal ${ADDRESS_MAX} karakter.`),
  notes: z.string().trim().max(NOTES_MAX, `Catatan maksimal ${NOTES_MAX} karakter.`),
});

/** Nilai mentah di form (sebelum trim). */
export type OrderFormInput = z.input<typeof orderFormSchema>;
/** Nilai setelah validasi (sudah di-trim). */
export type OrderFormValues = z.output<typeof orderFormSchema>;

/** Waktu lokal dari datetime-local -> ISO UTC berakhiran "Z" (format yang diterima BE). */
export function toScheduledAtIso(value: string): string {
  const date = parseLocalDateTime(value);
  if (!date) throw new Error("Tanggal dan jam tidak valid.");
  return date.toISOString();
}

/** Body POST order dari nilai form yang sudah tervalidasi. Harga tidak dikirim (dihitung BE). */
export function toCreateOrderInput(
  values: OrderFormValues,
  service: { id: string; providerId: string },
): CreateOrderInput {
  return {
    providerId: service.providerId,
    serviceId: service.id,
    scheduledAt: toScheduledAtIso(values.scheduledAt),
    address: values.address,
    ...(values.notes ? { notes: values.notes } : {}),
  };
}
