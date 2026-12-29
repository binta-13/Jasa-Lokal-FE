const LEGACY_REFRESH_TOKEN_KEY = "jasakita.refreshToken";

/** Hapus refresh token peninggalan auth Bearer (JK-15d) dari browser pengguna. Aman diulang. */
export function removeLegacyRefreshToken(): void {
  try {
    window.localStorage.removeItem(LEGACY_REFRESH_TOKEN_KEY);
  } catch {
    // Storage tidak bisa diakses (mis. mode privat): tidak ada yang bisa dihapus.
  }
}
