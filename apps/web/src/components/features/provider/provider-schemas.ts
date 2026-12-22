import { z } from "zod";

// SEMENTARA: pindahkan ke packages/contracts saat JK-04. BE saat ini hanya mewajibkan
// displayName dan city tidak kosong; batas panjang di sini aturan FE.

export const providerProfileFormSchema = z.object({
  displayName: z.string().trim().min(3, "Nama tampilan minimal 3 karakter").max(80, "Nama tampilan maksimal 80 karakter"),
  city: z.string().trim().min(2, "Kota wajib diisi").max(60, "Kota maksimal 60 karakter"),
  bio: z.string().trim().max(500, "Bio maksimal 500 karakter"),
});
export type ProviderProfileFormValues = z.infer<typeof providerProfileFormSchema>;

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format jam HH:MM");

export const availabilityFormSchema = z.object({
  slots: z.array(
    z
      .object({ dayOfWeek: z.string().regex(/^[0-6]$/, "Pilih hari"), startTime: time, endTime: time })
      // Format HH:MM bisa dibandingkan sebagai string, sama seperti validasi BE.
      .refine((slot) => slot.startTime < slot.endTime, {
        path: ["endTime"],
        error: "Jam selesai harus setelah jam mulai",
      }),
  ),
});
export type AvailabilityFormValues = z.infer<typeof availabilityFormSchema>;

// Asumsi: 0 = Minggu seperti Date#getDay. BE hanya memvalidasi rentang 0-6, perlu konfirmasi.
export const DAY_OPTIONS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"].map((label, value) => ({
  value: String(value),
  label,
}));
