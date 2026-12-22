import { ApiError } from "./client";

/** Pesan error untuk pengguna: pesan dari BE bila ada, selain itu pesan umum. */
export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : "Terjadi kesalahan. Coba lagi.";
}
