import { z } from "zod";

import { redirectToLogin } from "./auth-redirect";
import { apiErrorBodySchema } from "./envelope";
import { ensureMocking } from "./mocking";
import { clearSession, getAccessToken, getRefreshToken, getSessionVersion, setSession } from "./token-store";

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

export function getApiBaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_API_URL;
  if (!url) throw new ApiError("CONFIG_MISSING", "Alamat API belum dikonfigurasi.", null);
  return url.replace(/\/+$/, "");
}

export const AUTH_REFRESH_PATH = "/api/v1/auth/refresh";
const AUTH_LOGIN_PATH = "/api/v1/auth/login";
const AUTH_REGISTER_PATH = "/api/v1/auth/register";
const AUTH_LOGOUT_PATH = "/api/v1/auth/logout";

// 401 dari endpoint ini berarti kredensial salah atau sesi memang habis, bukan access token
// kedaluwarsa. Tidak boleh memicu refresh (dan refresh tidak boleh memicu dirinya sendiri).
// Logout menangani 401-nya sendiri (lihat logout() di auth.ts).
const NO_REFRESH_PATHS = [AUTH_LOGIN_PATH, AUTH_REGISTER_PATH, AUTH_REFRESH_PATH, AUTH_LOGOUT_PATH];

// Endpoint ini tidak butuh access token; access token lama (mungkin kedaluwarsa) tidak dikirim.
const NO_BEARER_PATHS = [AUTH_LOGIN_PATH, AUTH_REGISTER_PATH, AUTH_REFRESH_PATH];

/** Bagian token dari respons login, register, dan refresh. */
export const sessionTokensSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
});

const refreshResponseSchema = z.object({ data: sessionTokensSchema });

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

type ApiRequestOptions = {
  method?: HttpMethod;
  query?: URLSearchParams;
  /** Dikirim sebagai JSON. Tanpa body, header Content-Type tidak dipasang. */
  body?: unknown;
  signal?: AbortSignal;
};

/**
 * Auth memakai header `Authorization: Bearer` (BE tidak memakai cookie), jadi cookie tidak
 * dikirim (`credentials: "omit"`). Akibatnya setiap request dengan Bearer didahului preflight
 * CORS; gateway mengizinkan header `authorization` dan meng-cache preflight.
 */
async function send(url: string, { method = "GET", body, signal }: ApiRequestOptions, bearer: boolean): Promise<Response> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const accessToken = bearer ? getAccessToken() : null;
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  try {
    return await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "omit",
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError("NETWORK_ERROR", "Tidak dapat terhubung ke server.", null);
  }
}

async function toApiError(response: Response): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => undefined);
  const parsed = apiErrorBodySchema.safeParse(body);
  if (parsed.success) return new ApiError(parsed.data.error.code, parsed.data.error.message, response.status);
  return new ApiError("HTTP_ERROR", `Permintaan gagal (status ${response.status}).`, response.status);
}

const sessionExpired = () => new ApiError("SESSION_EXPIRED", "Sesi berakhir. Silakan masuk lagi.", 401);

const REFRESH_LOCK_NAME = "jasakita-auth-refresh";

/** Kunci antar-tab (Web Locks) bila tersedia; tanpa itu hanya single-flight per tab. */
function withRefreshLock(task: () => Promise<void>): Promise<void> {
  if (typeof navigator !== "undefined" && navigator.locks) return navigator.locks.request(REFRESH_LOCK_NAME, task);
  return task();
}

function postRefresh(refreshToken: string): Promise<Response> {
  return send(`${getApiBaseUrl()}${AUTH_REFRESH_PATH}`, { method: "POST", body: { refreshToken } }, false);
}

async function refreshWithLatestToken(): Promise<void> {
  const version = getSessionVersion();
  // Dibaca di dalam lock: tab lain mungkin sudah merotasi token selama menunggu.
  let refreshToken = getRefreshToken();
  if (!refreshToken) throw sessionExpired();

  let response = await postRefresh(refreshToken);
  if (response.status === 401) {
    // Tanpa Web Locks, tab lain bisa merotasi token di saat yang sama. Bila storage sudah
    // berisi token yang lebih baru, coba sekali lagi dengan token itu sebelum menyerah.
    const latest = getRefreshToken();
    if (latest && latest !== refreshToken) {
      refreshToken = latest;
      response = await postRefresh(latest);
    }
  }

  if (!response.ok) {
    const error = await toApiError(response);
    // Hanya hapus bila token yang ditolak masih token terakhir (bukan sudah diganti tab lain).
    if (response.status === 401 && getRefreshToken() === refreshToken) clearSession();
    throw error;
  }

  const parsed = refreshResponseSchema.safeParse(await response.json().catch(() => undefined));
  if (!parsed.success) throw new ApiError("INVALID_RESPONSE", "Respons server tidak sesuai format.", response.status);
  // Logout atau login lain terjadi selama refresh: jangan timpa sesi yang lebih baru.
  if (getSessionVersion() !== version) throw sessionExpired();
  setSession(parsed.data.data);
}

let refreshInFlight: Promise<void> | undefined;

/**
 * Satu refresh untuk semua request yang mendapat 401 bersamaan. BE merotasi refresh token dan
 * menolak token yang dipakai ulang, jadi refresh paralel (di tab ini maupun antar-tab) akan
 * gagal dan mengakhiri sesi. Hasil refresh (pasangan token baru) disimpan sebelum lock dilepas.
 */
export function refreshSession(): Promise<void> {
  refreshInFlight ??= withRefreshLock(refreshWithLatestToken).finally(() => {
    refreshInFlight = undefined;
  });
  return refreshInFlight;
}

/** Request ke API lalu validasi body dengan schema Zod. Dipakai fetcher di `lib/api`, bukan komponen. */
export async function apiRequest<T>(path: string, schema: z.ZodType<T>, options: ApiRequestOptions = {}): Promise<T> {
  await ensureMocking();

  const qs = options.query?.toString();
  const url = `${getApiBaseUrl()}${path}${qs ? `?${qs}` : ""}`;
  const bearer = !NO_BEARER_PATHS.includes(path);

  let response = await send(url, options, bearer);

  if (response.status === 401 && !NO_REFRESH_PATHS.includes(path)) {
    if (!getRefreshToken()) {
      // Belum login atau sesi sudah dibersihkan: tidak ada yang bisa di-refresh.
      // Di server (SSR) selalu jalur ini; redirectToLogin() tidak berbuat apa-apa di sana.
      clearSession();
      redirectToLogin();
      throw await toApiError(response);
    }
    try {
      await refreshSession();
    } catch (error) {
      // Hanya 401 dari refresh yang berarti sesi habis. Error jaringan/5xx diteruskan apa adanya.
      if (error instanceof ApiError && error.status === 401) redirectToLogin();
      throw error;
    }
    // Ulangi sekali dengan access token baru. Bila masih 401, jatuh ke penanganan error di bawah.
    response = await send(url, options, bearer);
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
