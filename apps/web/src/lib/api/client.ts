import type { z } from "zod";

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

type ApiGetOptions = { query?: URLSearchParams; signal?: AbortSignal };

/** GET ke API lalu validasi body dengan schema Zod. Dipakai fetcher di `lib/api`, bukan komponen. */
export async function apiGet<T>(path: string, schema: z.ZodType<T>, { query, signal }: ApiGetOptions = {}): Promise<T> {
  await ensureMocking();

  const qs = query?.toString();
  const url = `${getApiBaseUrl()}${path}${qs ? `?${qs}` : ""}`;

  let response: Response;
  try {
    response = await fetch(url, { headers: { Accept: "application/json" }, signal });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError("NETWORK_ERROR", "Tidak dapat terhubung ke server.", null);
  }

  const body: unknown = await response.json().catch(() => undefined);

  if (!response.ok) {
    const parsedError = apiErrorBodySchema.safeParse(body);
    if (parsedError.success) {
      throw new ApiError(parsedError.data.error.code, parsedError.data.error.message, response.status);
    }
    throw new ApiError("HTTP_ERROR", `Permintaan gagal (status ${response.status}).`, response.status);
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError("INVALID_RESPONSE", "Respons server tidak sesuai format.", response.status);
  }
  return parsed.data;
}
