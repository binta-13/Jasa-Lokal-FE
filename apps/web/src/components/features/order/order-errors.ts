import { ApiError } from "@/lib/api/client";

import type { OrderFormInput } from "./order-schemas";

/** Aksi yang ditawarkan bersama error yang memblokir pengiriman. */
export type OrderErrorAction = "reload-service" | "search-other";

/**
 * - `field`: tampil inline di field tersebut (dengan fokus).
 * - `blocking`: mengirim ulang tidak akan berhasil; alert inline dan tombol kirim dinonaktifkan.
 * - `retry`: gangguan sementara; toast, isian tetap, boleh kirim lagi.
 * - `silent`: sudah ditangani di tempat lain (401: client API refresh lalu redirect ke /login).
 */
export type OrderSubmitError =
  | { kind: "field"; field: keyof OrderFormInput; message: string }
  | { kind: "blocking"; message: string; action?: OrderErrorAction }
  | { kind: "retry"; message: string }
  | { kind: "silent" };

const GENERIC_RETRY: OrderSubmitError = {
  kind: "retry",
  message: "Pesanan belum terkirim. Coba lagi beberapa saat lagi.",
};

// Pesan dari FE (bukan teks BE) agar konsisten dan ramah. Kode dari order-service BE (8e74cd4).
// Map, bukan objek biasa, agar kode seperti "constructor" tidak cocok dengan prototype.
const BY_CODE = new Map<string, OrderSubmitError>([
  [
    "INVALID_SCHEDULE",
    { kind: "field", field: "scheduledAt", message: "Jadwal harus di masa depan. Pilih tanggal dan jam lain." },
  ],
  // BE mengirim detail per field (Zod flatten) di error.details, tetapi ApiError belum
  // membawanya. Validasi FE mengikuti aturan BE, jadi kasus ini seharusnya jarang.
  ["VALIDATION_ERROR", { kind: "retry", message: "Data pesanan belum valid. Periksa kembali isian Anda." }],
  [
    "PROVIDER_MISMATCH",
    {
      kind: "blocking",
      message: "Data layanan sudah berubah. Muat ulang halaman lalu coba lagi.",
      action: "reload-service",
    },
  ],
  [
    "SERVICE_INACTIVE",
    { kind: "blocking", message: "Layanan ini sedang tidak tersedia untuk dipesan.", action: "search-other" },
  ],
  ["PROVIDER_NOT_VERIFIED", { kind: "blocking", message: "Penyedia jasa ini belum dapat menerima pesanan." }],
  [
    "INVALID_PRICE",
    { kind: "blocking", message: "Harga layanan ini belum valid, jadi belum bisa dipesan. Coba lagi nanti." },
  ],
  [
    "NOT_FOUND",
    { kind: "blocking", message: "Layanan atau penyedia jasa tidak ditemukan.", action: "search-other" },
  ],
  // Praktis tidak muncul saat ini; tetap dipetakan sebagai pengaman.
  ["FORBIDDEN", { kind: "blocking", message: "Akun Anda tidak dapat membuat pesanan ini." }],
  // Respons sukses (2xx) yang tidak sesuai format: order kemungkinan SUDAH dibuat. Kirim ulang
  // diblokir karena BE tidak punya idempotency dan bisa membuat order ganda.
  ["INVALID_RESPONSE", { kind: "blocking", message: "Pesanan mungkin sudah dibuat. Periksa dulu sebelum mengirim ulang." }],
  ["NETWORK_ERROR", { kind: "retry", message: "Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi." }],
]);

/** Petakan error dari `createOrder` ke cara menampilkannya di form order. */
export function describeOrderError(error: unknown): OrderSubmitError {
  if (!(error instanceof ApiError)) return GENERIC_RETRY;
  if (error.status === 401) return { kind: "silent" };
  return BY_CODE.get(error.code) ?? GENERIC_RETRY;
}
