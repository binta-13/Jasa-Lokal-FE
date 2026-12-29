import { ApiError } from "@/lib/api/client";

/**
 * - `closed`: mengulang aksi yang sama tidak berguna; dialog ditutup lalu toast.
 * - `retry`: boleh dicoba lagi; inline di dialog, atau toast untuk aksi tanpa dialog.
 * - `silent`: sudah ditangani di tempat lain (401: client API refresh lalu redirect ke /login).
 */
export type OrderActionError =
  | { kind: "closed"; title: string; message: string }
  | { kind: "retry"; message: string }
  | { kind: "silent" };

/** Juga dipakai saat status berubah selagi dialog konfirmasi terbuka. */
export const STATUS_CHANGED = {
  kind: "closed",
  title: "Status pesanan sudah berubah",
  message: "Periksa status terbaru di daftar pesanan.",
} as const satisfies OrderActionError;

/** Petakan error dari `transitionOrder` ke cara menampilkannya. Teks selalu dari FE, bukan BE. */
export function describeOrderActionError(error: unknown): OrderActionError {
  const { code, status } = error instanceof ApiError ? error : { code: "", status: null };

  if (status === 401) return { kind: "silent" };
  // Dicek sebelum status lain: BE menjawab 2xx, jadi transisi kemungkinan sudah terjadi.
  if (code === "INVALID_RESPONSE") {
    return {
      kind: "closed",
      title: "Aksi mungkin sudah berhasil",
      message: "Periksa status pesanan sebelum mencoba lagi.",
    };
  }
  if (status === 409) return STATUS_CHANGED;
  if (status === 403) {
    return { kind: "closed", title: "Aksi tidak diizinkan", message: "Akun Anda tidak dapat mengubah pesanan ini." };
  }
  if (status === 404) {
    return { kind: "closed", title: "Pesanan tidak ditemukan", message: "Pesanan ini mungkin sudah tidak tersedia." };
  }
  if (code === "NETWORK_ERROR") {
    return { kind: "retry", message: "Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi." };
  }
  if (code === "TIMEOUT") {
    return {
      kind: "retry",
      message:
        "Server terlalu lama merespons. Aksi mungkin sudah berhasil, jadi periksa status pesanan sebelum mencoba lagi.",
    };
  }
  if (status === 429) {
    return { kind: "retry", message: "Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi." };
  }
  return { kind: "retry", message: "Aksi belum berhasil. Coba lagi beberapa saat lagi." };
}
