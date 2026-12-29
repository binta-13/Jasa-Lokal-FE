import type { z } from "zod";

import { redirectToLogin } from "./auth-redirect";
import { apiErrorBodySchema } from "./envelope";
import { ensureMocking } from "./mocking";

/** Error dari lapisan API. `code` dari body error BE bila ada, selain itu kode lokal. */
export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number | null,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * Bila proxy aktif, browser memakai path relatif (`/api/v1/...`) yang diteruskan ke BE oleh
 * rewrite di `next.config.ts`, sehingga cookie sesi menjadi milik domain web. Server (SSR)
 * selalu memanggil BE langsung.
 */
export function getApiBaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_API_URL;
  if (!url) throw new ApiError("CONFIG_MISSING", "Alamat API belum dikonfigurasi.", null);
  if (process.env.NEXT_PUBLIC_API_PROXY === "enabled" && typeof window !== "undefined") return "";
  return url.replace(/\/+$/, "");
}

export const AUTH_REFRESH_PATH = "/api/v1/auth/refresh";
const AUTH_LOGIN_PATH = "/api/v1/auth/login";
const AUTH_REGISTER_PATH = "/api/v1/auth/register";
const AUTH_LOGOUT_PATH = "/api/v1/auth/logout";

// 401 dari endpoint ini berarti kredensial salah atau sesi memang habis, bukan access token
// kedaluwarsa. Tidak boleh memicu refresh (dan refresh tidak boleh memicu dirinya sendiri).
const NO_REFRESH_PATHS = [AUTH_LOGIN_PATH, AUTH_REGISTER_PATH, AUTH_REFRESH_PATH, AUTH_LOGOUT_PATH];

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

type ApiRequestOptions = {
  method?: HttpMethod;
  query?: URLSearchParams;
  /** Dikirim sebagai JSON. Tanpa body, header Content-Type tidak dipasang. */
  body?: unknown;
  signal?: AbortSignal;
};

/**
 * Sesi memakai cookie httpOnly dari BE (keputusan TL, JK-15e), jadi setiap request wajib
 * `credentials: "include"`. Token tidak pernah dibaca atau disimpan di JS. Header Authorization
 * tidak boleh dikirim: BE mendahulukannya daripada cookie.
 */
async function send(url: string, { method = "GET", body, signal }: ApiRequestOptions): Promise<Response> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  try {
    return await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "include",
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw networkError();
  }
}

const networkError = () => new ApiError("NETWORK_ERROR", "Tidak dapat terhubung ke server.", null);

async function toApiError(response: Response): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => undefined);
  const parsed = apiErrorBodySchema.safeParse(body);
  if (parsed.success) return new ApiError(parsed.data.error.code, parsed.data.error.message, response.status);
  return new ApiError("HTTP_ERROR", `Permintaan gagal (status ${response.status}).`, response.status);
}

const AUTH_LOCK_NAME = "jasakita-auth-refresh";

/** Dua kali batas gateway BE (5 detik), dan di bawah batas transisi pesanan (15 detik). */
export const AUTH_TIMEOUT_MS = 10_000;

let localQueue: Promise<unknown> = Promise.resolve();

/** Web Locks (antar-tab) bila tersedia. Tanpa itu (mis. bukan HTTPS) hanya berurutan di tab ini. */
function runExclusive<T>(task: () => Promise<T>): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.locks) return navigator.locks.request(AUTH_LOCK_NAME, task);
  const run = localQueue.then(task);
  localQueue = run.catch(() => undefined);
  return run;
}

/**
 * Semua request yang mengubah cookie sesi (refresh, login, register, logout) berjalan satu per
 * satu. Tanpa ini, respons refresh yang terlambat bisa memasang sesi lagi setelah logout, atau
 * menimpa/menghapus cookie dari login yang lebih baru.
 *
 * Batas waktu dihitung setelah lock didapat, agar satu request yang menggantung tidak menahan
 * semua tab. `task` tidak boleh memicu refresh (deadlock); lihat NO_REFRESH_PATHS.
 */
export function withAuthLock<T>(task: (signal: AbortSignal) => Promise<T>): Promise<T> {
  return runExclusive(async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), AUTH_TIMEOUT_MS);
    try {
      return await task(controller.signal);
    } catch (error) {
      if (controller.signal.aborted && !(error instanceof ApiError)) throw networkError();
      throw error;
    } finally {
      clearTimeout(timer);
    }
  });
}

let refreshInFlight: Promise<void> | undefined;

/**
 * Satu refresh untuk semua request yang mendapat 401 bersamaan. BE merotasi refresh token dan
 * mencabut SEMUA sesi user bila token lama dipakai ulang, jadi refresh paralel tidak boleh
 * terjadi. Tab yang menunggu lock otomatis memakai cookie terbaru dari browser.
 */
function refreshSession(): Promise<void> {
  refreshInFlight ??= withAuthLock(async (signal) => {
    const response = await send(`${getApiBaseUrl()}${AUTH_REFRESH_PATH}`, { method: "POST", signal });
    // Body sukses sengaja tidak divalidasi: cookie sudah dirotasi begitu BE menjawab 2xx.
    if (!response.ok) throw await toApiError(response);
  }).finally(() => {
    refreshInFlight = undefined;
  });
  return refreshInFlight;
}

/** Request ke API lalu validasi body dengan schema Zod. Dipakai fetcher di `lib/api`, bukan komponen. */
export async function apiRequest<T>(path: string, schema: z.ZodType<T>, options: ApiRequestOptions = {}): Promise<T> {
  await ensureMocking();

  const qs = options.query?.toString();
  const url = `${getApiBaseUrl()}${path}${qs ? `?${qs}` : ""}`;

  let response = await send(url, options);

  // Di server (SSR) tidak ada cookie pengguna, jadi tidak ada yang bisa di-refresh.
  if (response.status === 401 && typeof window !== "undefined" && !NO_REFRESH_PATHS.includes(path)) {
    try {
      await refreshSession();
    } catch (error) {
      // Hanya 401 dari refresh yang berarti sesi habis. Error jaringan/5xx diteruskan apa adanya.
      if (error instanceof ApiError && error.status === 401) redirectToLogin();
      throw error;
    }
    // Ulangi sekali dengan cookie baru. Bila masih 401, jatuh ke penanganan error di bawah.
    response = await send(url, options);
  }

  if (!response.ok) throw await toApiError(response);

  // 204 dan respons kosong lain divalidasi sebagai `undefined`.
  const body: unknown = response.status === 204 ? undefined : await response.json().catch(() => undefined);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError("INVALID_RESPONSE", "Respons server tidak sesuai format.", response.status);
  }
  return parsed.data;
}

type ApiGetOptions = Pick<ApiRequestOptions, "query" | "signal">;

export function apiGet<T>(path: string, schema: z.ZodType<T>, options: ApiGetOptions = {}): Promise<T> {
  return apiRequest(path, schema, { ...options, method: "GET" });
}
