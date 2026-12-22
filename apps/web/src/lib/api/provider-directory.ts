// SEMENTARA, pindahkan ke packages/contracts setelah JK-04.
//
// Daftar provider publik dari provider-service BE: GET /api/v1/provider.
// Hanya provider VERIFIED, tanpa login. Query BE: q (nama/bio), city, category (slug), sort (rating|newest),
// page (mulai 1), limit (1-50). Pagination berbasis halaman, bukan cursor.
import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { ApiError, apiGet } from "./client";
import { queryKeys } from "./query-keys";

const decimal = z.union([z.string(), z.number()]).transform(Number).pipe(z.number().finite());

export const providerCategorySchema = z.object({ id: z.string(), name: z.string(), slug: z.string() });
export type ProviderCategory = z.infer<typeof providerCategorySchema>;

export const publicProviderSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  bio: z.string().nullable(),
  city: z.string(),
  latitude: decimal.nullable(),
  longitude: decimal.nullable(),
  ratingAvg: decimal,
  ratingCount: z.number().int().nonnegative(),
  createdAt: z.string(),
  categories: z.array(providerCategorySchema),
});
export type PublicProvider = z.infer<typeof publicProviderSchema>;

export const providerListResponseSchema = z.object({
  data: z.array(publicProviderSchema),
  error: z.null(),
  meta: z.object({
    page: z.number().int().positive(),
    limit: z.number().int().positive(),
    total: z.number().int().nonnegative(),
    totalPages: z.number().int().nonnegative(),
  }),
});
export type ProviderListResponse = z.infer<typeof providerListResponseSchema>;

export const PROVIDER_SORTS = ["rating", "newest"] as const;
export type ProviderSort = (typeof PROVIDER_SORTS)[number];
export const DEFAULT_PROVIDER_SORT: ProviderSort = "rating";
export const PROVIDER_PAGE_SIZE = 12;

export type ProviderFilters = { q?: string; city?: string; category?: string; sort: ProviderSort; page: number };
export type RawSearchParams = Record<string, string | string[] | undefined>;

const MAX_PAGE = 10_000;

const text = (max: number) =>
  z
    .string()
    .trim()
    .transform((value) => value.slice(0, max))
    .pipe(z.string().min(1));
const sortSchema = z.enum(PROVIDER_SORTS);
const slugSchema = z.string().max(60).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const pageSchema = z
  .string()
  .regex(/^[1-9]\d{0,4}$/)
  .transform(Number)
  .pipe(z.number().max(MAX_PAGE));

function parseOrUndefined<T>(schema: z.ZodType<T, string>, value: string | undefined): T | undefined {
  if (value === undefined) return undefined;
  const result = schema.safeParse(value);
  return result.success ? result.data : undefined;
}

/** URL adalah sumber state halaman /cari. Nilai tidak valid dibuang, bukan error. */
export function parseProviderFilters(input: RawSearchParams | URLSearchParams): ProviderFilters {
  const get = (key: string): string | undefined => {
    if (input instanceof URLSearchParams) return input.get(key) ?? undefined;
    const value = input[key];
    return Array.isArray(value) ? value[0] : value;
  };
  return {
    q: parseOrUndefined(text(100), get("q")),
    city: parseOrUndefined(text(60), get("city")),
    category: parseOrUndefined(slugSchema, get("category")),
    sort: parseOrUndefined(sortSchema, get("sort")) ?? DEFAULT_PROVIDER_SORT,
    page: parseOrUndefined(pageSchema, get("page")) ?? 1,
  };
}

/** Query string kanonik untuk URL halaman: urutan tetap, default dihilangkan. */
export function toProviderQueryString({ q, city, category, sort, page }: ProviderFilters): string {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (city) params.set("city", city);
  if (category) params.set("category", category);
  if (sort !== DEFAULT_PROVIDER_SORT) params.set("sort", sort);
  if (page > 1) params.set("page", String(page));
  return params.toString();
}

function toApiParams({ q, city, category, sort, page }: ProviderFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (city) params.set("city", city);
  if (category) params.set("category", category);
  params.set("sort", sort);
  params.set("page", String(page));
  params.set("limit", String(PROVIDER_PAGE_SIZE));
  return params;
}

export function fetchProviders(
  filters: ProviderFilters,
  { signal }: { signal?: AbortSignal } = {},
): Promise<ProviderListResponse> {
  return apiGet("/api/v1/provider", providerListResponseSchema, { query: toApiParams(filters), signal });
}

/** Dipakai `prefetchQuery` di server (SSR) dan `useQuery` di client dengan key yang sama. */
export function providersQueryOptions(filters: ProviderFilters) {
  const normalized: ProviderFilters = parseProviderFilters(new URLSearchParams(toProviderQueryString(filters)));
  return queryOptions({
    queryKey: queryKeys.provider.list(normalized),
    queryFn: ({ signal }) => fetchProviders(normalized, { signal }),
    retry: 1,
  });
}

export function useProviders(filters: ProviderFilters) {
  // Hasil lama tetap tampil saat pindah halaman/filter, agar layout tidak melompat.
  return useQuery({ ...providersQueryOptions(filters), placeholderData: keepPreviousData });
}

// Detail provider publik: GET /api/v1/provider/:id. BE hanya mengembalikan provider VERIFIED,
// selain itu 404 (dikenali dari status HTTP, kode error belum diketahui).
// ASUMSI, konfirmasi ke BE: bentuk `data` sama dengan item daftar, tetapi `categories` bisa
// tidak ikut (baris profil saja), jadi opsional dengan default [].
const providerDetailResponseSchema = z.object({
  data: publicProviderSchema.extend({ categories: z.array(providerCategorySchema).default([]) }),
  error: z.null(),
  meta: z.object({}),
});

export async function fetchProvider(id: string, { signal }: { signal?: AbortSignal } = {}): Promise<PublicProvider> {
  const response = await apiGet(`/api/v1/provider/${encodeURIComponent(id)}`, providerDetailResponseSchema, { signal });
  return response.data;
}

export const isNotFoundError = (error: unknown): boolean => error instanceof ApiError && error.status === 404;

export function providerQueryOptions(id: string) {
  return queryOptions({
    queryKey: queryKeys.provider.detail(id),
    queryFn: ({ signal }) => fetchProvider(id, { signal }),
    // 404 sudah final; error lain dicoba ulang sekali.
    retry: (failureCount, error) => !isNotFoundError(error) && failureCount < 1,
  });
}

export function useProvider(id: string) {
  return useQuery(providerQueryOptions(id));
}

// Kategori yang punya provider terverifikasi, untuk filter /cari. Urut jumlah provider.
export const providerCategoryOptionSchema = providerCategorySchema.extend({
  providerCount: z.number().int().nonnegative(),
});
export type ProviderCategoryOption = z.infer<typeof providerCategoryOptionSchema>;

const providerCategoriesResponseSchema = z.object({
  data: z.array(providerCategoryOptionSchema),
  error: z.null(),
  meta: z.object({ count: z.number().int().nonnegative() }),
});

export async function fetchProviderCategories({ signal }: { signal?: AbortSignal } = {}): Promise<ProviderCategoryOption[]> {
  const response = await apiGet("/api/v1/provider/categories", providerCategoriesResponseSchema, { signal });
  return response.data;
}

export function providerCategoriesQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.provider.categories,
    queryFn: ({ signal }) => fetchProviderCategories({ signal }),
    // Jumlah provider per kategori jarang berubah selama satu kunjungan.
    staleTime: 5 * 60 * 1000,
  });
}

export function useProviderCategories() {
  return useQuery(providerCategoriesQueryOptions());
}
