import { z } from "zod";

import { priceTypeSchema } from "@/lib/api/search-types";

// SEMENTARA: pindahkan ke packages/contracts saat JK-04. BE mewajibkan semua field terisi
// dan price > 0; batas panjang di sini aturan FE.

export const serviceFormSchema = z.object({
  title: z.string().trim().min(5, "Judul minimal 5 karakter").max(100, "Judul maksimal 100 karakter"),
  description: z.string().trim().min(10, "Deskripsi minimal 10 karakter").max(2000, "Deskripsi maksimal 2000 karakter"),
  categoryId: z.string().min(1, "Pilih kategori"),
  priceType: priceTypeSchema,
  // Rupiah bulat, 1 sampai 999.999.999. Titik pemisah ribuan boleh diketik.
  price: z
    .string()
    .transform((value) => value.replace(/[.\s]/g, ""))
    .pipe(z.string().regex(/^[1-9]\d{0,8}$/, "Harga harus angka rupiah lebih dari 0")),
});
export type ServiceFormInput = z.input<typeof serviceFormSchema>;
export type ServiceFormValues = z.output<typeof serviceFormSchema>;

export const PRICE_TYPE_OPTIONS = [
  { value: "FIXED", label: "Harga tetap" },
  { value: "HOURLY", label: "Per jam" },
];
