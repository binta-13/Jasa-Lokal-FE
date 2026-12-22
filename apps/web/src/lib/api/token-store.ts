/**
 * Penyimpanan token sesi (keputusan TL, JK-15d). Satu-satunya tempat token disentuh selain
 * client.ts dan auth.ts; API sengaja sempit agar mudah diganti (mis. BFF + httpOnly cookie).
 *
 * - Access token hanya di memori modul, hilang saat reload.
 * - Refresh token di localStorage agar sesi bertahan saat reload dan bisa dibaca tab lain.
 *   Akses storage bisa throw (mode privat, storage dimatikan); saat itu refresh token
 *   disimpan di memori sehingga sesi hanya bertahan selama tab terbuka.
 * - Di server (SSR) selalu kosong: memori modul di server dipakai bersama semua request.
 *
 * Token tidak boleh masuk log, URL, query cache, atau pesan error.
 */

export const REFRESH_TOKEN_STORAGE_KEY = "jasakita.refreshToken";

export type SessionTokens = { accessToken: string; refreshToken: string };

let accessToken: string | null = null;
let refreshTokenFallback: string | null = null;
let sessionVersion = 0;

const isBrowser = () => typeof window !== "undefined";

export function getAccessToken(): string | null {
  return isBrowser() ? accessToken : null;
}

export function getRefreshToken(): string | null {
  if (!isBrowser()) return null;
  try {
    return window.localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
  } catch {
    return refreshTokenFallback;
  }
}

export function setSession(tokens: SessionTokens): void {
  if (!isBrowser()) return;
  accessToken = tokens.accessToken;
  sessionVersion += 1;
  try {
    window.localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, tokens.refreshToken);
    refreshTokenFallback = null;
  } catch {
    refreshTokenFallback = tokens.refreshToken;
  }
}

export function clearSession(): void {
  accessToken = null;
  refreshTokenFallback = null;
  sessionVersion += 1;
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
  } catch {
    // Storage tidak bisa diakses: tidak ada yang tersimpan di sana.
  }
}

/** Berubah setiap kali sesi diset atau dibersihkan. Dipakai refresh agar tidak menimpa sesi yang lebih baru. */
export function getSessionVersion(): number {
  return sessionVersion;
}
