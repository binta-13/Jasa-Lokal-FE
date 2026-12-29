import { ApiError } from "@/lib/api/client";

/**
 * - `load`: ulasan (mungkin) sudah tersimpan di BE, jadi muat dan tampilkan. `message` dipakai bila
 *   pemuatan itu gagal.
 * - `retry`: isian tetap ada dan boleh dikirim lagi.
 * - `silent`: sudah ditangani di tempat lain (401: client API refresh lalu redirect ke /login).
 */
export type ReviewError =
  | { kind: "load"; alreadyReviewed: boolean; message: string }
  | { kind: "retry"; message: string }
  | { kind: "silent" };

const retry = (message: string): ReviewError => ({ kind: "retry", message });

/** Petakan error dari `createReview` ke cara menampilkannya. Teks selalu dari FE, bukan BE. */
export function describeReviewError(error: unknown): ReviewError {
  const { code, status } = error instanceof ApiError ? error : { code: "", status: null };

  if (status === 401) return { kind: "silent" };
  if (code === "REVIEW_EXISTS") {
    return {
      kind: "load",
      alreadyReviewed: true,
      message: "Pesanan ini sudah diulas, tetapi ulasannya belum dapat dimuat.",
    };
  }
  // BE menjawab 2xx, jadi ulasan kemungkinan sudah tersimpan.
  if (code === "INVALID_RESPONSE") {
    return {
      kind: "load",
      alreadyReviewed: false,
      message: "Ulasan mungkin sudah tersimpan, tetapi belum dapat dimuat.",
    };
  }
  // Kelayakan dikirim BE lewat message broker, jadi bisa terlambat sesaat.
  if (code === "REVIEW_NOT_ELIGIBLE") {
    return retry("Pesanan baru saja selesai dan sedang diproses. Coba lagi beberapa saat.");
  }
  if (code === "VALIDATION_ERROR" || code === "INVALID_RATING") {
    return retry("Ulasan belum dapat diterima. Periksa rating dan komentar Anda.");
  }
  if (status === 403) return retry("Akun Anda tidak dapat mengulas pesanan ini.");
  if (code === "NETWORK_ERROR") {
    return retry("Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.");
  }
  if (status === 429) return retry("Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.");
  return retry("Ulasan belum terkirim. Coba lagi beberapa saat lagi.");
}
