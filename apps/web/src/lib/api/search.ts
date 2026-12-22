import { queryOptions, useQuery } from "@tanstack/react-query";

import { apiGet } from "./client";
import { queryKeys } from "./query-keys";
import { toApiSearchParams, type SearchFilters } from "./search-params";
import {
  categoriesResponseSchema,
  searchServicesResponseSchema,
  type Category,
  type SearchServicesResponse,
} from "./search-types";

export const CATALOG_SERVICES_PATH = "/api/v1/catalog/services";
export const CATALOG_CATEGORIES_PATH = "/api/v1/catalog/categories";

export async function fetchCategories({ signal }: { signal?: AbortSignal } = {}): Promise<Category[]> {
  const response = await apiGet(CATALOG_CATEGORIES_PATH, categoriesResponseSchema, { signal });
  return response.data;
}

export function categoriesQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.catalog.categories,
    queryFn: ({ signal }) => fetchCategories({ signal }),
    // Kategori jarang berubah; cukup diambil sekali per sesi.
    staleTime: Infinity,
  });
}

type SearchServicesOptions = {
  signal?: AbortSignal;
  /** Sumber daftar kategori untuk pemetaan slug. Default: request langsung ke API. */
  getCategories?: () => Promise<Category[]>;
};

const EMPTY_RESULT: SearchServicesResponse = { data: [], error: null, meta: { count: 0 } };

export async function searchServices(
  filters: SearchFilters,
  { signal, getCategories = () => fetchCategories({ signal }) }: SearchServicesOptions = {},
): Promise<SearchServicesResponse> {
  let categoryId: string | undefined;
  if (filters.category) {
    const categories = await getCategories();
    categoryId = categories.find((category) => category.slug === filters.category)?.id;
    // Slug yang tidak dikenal BE berarti tidak ada layanan di kategori itu.
    if (!categoryId) return EMPTY_RESULT;
  }

  return apiGet(CATALOG_SERVICES_PATH, searchServicesResponseSchema, {
    query: toApiSearchParams(filters, categoryId),
    signal,
  });
}

/** Dipakai `useQuery` di client, dan nanti `prefetchQuery` di server. */
export function searchServicesQueryOptions(filters: SearchFilters) {
  return queryOptions({
    queryKey: queryKeys.search.services(filters),
    queryFn: ({ signal, client }) =>
      searchServices(filters, { signal, getCategories: () => client.ensureQueryData(categoriesQueryOptions()) }),
    // Satu kali coba ulang; selebihnya pengguna memakai tombol "Coba lagi".
    retry: 1,
  });
}

export function useSearchServices(filters: SearchFilters) {
  return useQuery(searchServicesQueryOptions(filters));
}
