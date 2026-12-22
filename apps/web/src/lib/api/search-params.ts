// Parse dan serialisasi filter pencarian dari/ke query string. URL adalah satu-satunya
// sumber state halaman /cari. Nilai tidak valid dibuang (bukan error) agar URL lama atau
// hasil ketik manual tetap bisa dibuka.
import { z } from "zod";

import { DEFAULT_SEARCH_SORT, searchSortSchema, type SearchSort } from "./search-types";

export type SearchFilters = {
  q?: string;
  /**
   * Slug kategori (dari home-content.ts). BE memfilter dengan `categoryId`, jadi slug
   * dipetakan lewat GET /api/v1/catalog/categories sebelum request.
   */
  category?: string;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  sort: SearchSort;
};

export type RawSearchParams = Record<string, string | string[] | undefined>;

const MAX_Q_LENGTH = 100;
const MAX_CITY_LENGTH = 60;

const textSchema = (max: number) =>
  z
    .string()
    .trim()
    .transform((value) => value.slice(0, max))
    .pipe(z.string().min(1));
const slugSchema = z.string().max(60).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
// Integer rupiah >= 0, maksimal 9 digit.
const priceSchema = z
  .string()
  .regex(/^\d{1,9}$/)
  .transform(Number);

function parseOrUndefined<T>(schema: z.ZodType<T, string>, value: string | undefined): T | undefined {
  if (value === undefined) return undefined;
  const result = schema.safeParse(value);
  return result.success ? result.data : undefined;
}

export function parseSearchFilters(input: RawSearchParams | URLSearchParams): SearchFilters {
  const get = (key: string): string | undefined => {
    if (input instanceof URLSearchParams) return input.get(key) ?? undefined;
    const value = input[key];
    return Array.isArray(value) ? value[0] : value;
  };

  let minPrice = parseOrUndefined(priceSchema, get("minPrice"));
  let maxPrice = parseOrUndefined(priceSchema, get("maxPrice"));
  // Rentang terbalik tidak bisa ditebak maksudnya: buang keduanya.
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    minPrice = undefined;
    maxPrice = undefined;
  }

  return {
    q: parseOrUndefined(textSchema(MAX_Q_LENGTH), get("q")),
    category: parseOrUndefined(slugSchema, get("category")),
    city: parseOrUndefined(textSchema(MAX_CITY_LENGTH), get("city")),
    minPrice,
    maxPrice,
    sort: parseOrUndefined(searchSortSchema, get("sort")) ?? DEFAULT_SEARCH_SORT,
  };
}

/** Urutan key tetap; dipakai untuk URL, query key, dan request API. */
const FILTER_KEYS = ["q", "category", "city", "minPrice", "maxPrice", "sort"] as const;

/** Hanya field yang terisi, sort selalu ada. Bentuk stabil untuk query key dan request API. */
export function normalizeSearchFilters(filters: SearchFilters): SearchFilters {
  const normalized: SearchFilters = { sort: filters.sort };
  for (const key of FILTER_KEYS) {
    const value = filters[key];
    if (value !== undefined && value !== "") Object.assign(normalized, { [key]: value });
  }
  return normalized;
}

function toEntries(filters: SearchFilters): [string, string][] {
  const normalized = normalizeSearchFilters(filters);
  return FILTER_KEYS.flatMap((key) => {
    const value = normalized[key];
    return value === undefined ? [] : [[key, String(value)] as [string, string]];
  });
}

/**
 * Query string untuk GET /api/v1/catalog/services. BE baru menerima `q` dan `categoryId`
 * (UUID, hasil pemetaan slug); city, harga, dan sort belum didukung sehingga tidak dikirim.
 */
export function toApiSearchParams(filters: SearchFilters, categoryId?: string): URLSearchParams {
  const params = new URLSearchParams();
  const { q } = normalizeSearchFilters(filters);
  if (q) params.set("q", q);
  if (categoryId) params.set("categoryId", categoryId);
  return params;
}

/** Query string kanonik untuk URL halaman (tanpa "?"): sort default dihilangkan. */
export function toSearchQueryString(filters: SearchFilters): string {
  const entries = toEntries(filters).filter(([key, value]) => key !== "sort" || value !== DEFAULT_SEARCH_SORT);
  return new URLSearchParams(entries).toString();
}
