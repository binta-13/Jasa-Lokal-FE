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

export function getApiBaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_API_URL;
  if (!url) throw new ApiError("CONFIG_MISSING", "Alamat API belum dikonfigurasi.", null);
  return url.replace(/\/+$/, "");
}

export const AUTH_REFRESH_PATH = "/api/v1/auth/refresh";

// 401 dari endpoint ini berarti kredensial salah atau sesi memang habis, bukan access token
// kedaluwarsa. Tidak boleh memicu refresh (dan refresh tidak boleh memicu dirinya sendiri).
const NO_REFRESH_PATHS = ["/api/v1/auth/login", "/api/v1/auth/register", AUTH_REFRESH_PATH, "/api/v1/auth/logout"];

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

type ApiRequestOptions = {
  method?: HttpMethod;
  query?: URLSearchParams;
  /** Dikirim sebagai JSON. Tanpa body, header Content-Type tidak dipasang. */
  body?: unknown;
  signal?: AbortSignal;
};

/**
 * Sesi memakai httpOnly cookie dari BE, jadi setiap request wajib `credentials: "include"`.
 * Token tidak pernah dibaca atau disimpan di JS.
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
    throw new ApiError("NETWORK_ERROR", "Tidak dapat terhubung ke server.", null);
  }
}

async function toApiError(response: Response): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => undefined);
  const parsed = apiErrorBodySchema.safeParse(body);
  if (parsed.success) return new ApiError(parsed.data.error.code, parsed.data.error.message, response.status);
  return new ApiError("HTTP_ERROR", `Permintaan gagal (status ${response.status}).`, response.status);
}

let refreshInFlight: Promise<void> | undefined;

/**
 * Satu refresh untuk semua request yang mendapat 401 bersamaan. BE merotasi refresh token
 * dan menganggap token lama yang dipakai ulang sebagai pencurian (semua sesi dicabut),
 * jadi refresh paralel tidak boleh terjadi.
 */
function refreshSession(): Promise<void> {
  refreshInFlight ??= (async () => {
    const response = await send(`${getApiBaseUrl()}${AUTH_REFRESH_PATH}`, { method: "POST" });
    if (!response.ok) throw await toApiError(response);
  })().finally(() => {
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

  if (response.status === 401 && !NO_REFRESH_PATHS.includes(path)) {
    try {
      await refreshSession();
    } catch (error) {
      // Hanya 401 dari refresh yang berarti sesi habis. Error jaringan/5xx diteruskan apa adanya.
      if (error instanceof ApiError && error.status === 401) redirectToLogin();
      throw error;
    }
    // Ulangi sekali. Bila masih 401, jatuh ke penanganan error di bawah tanpa refresh lagi.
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
