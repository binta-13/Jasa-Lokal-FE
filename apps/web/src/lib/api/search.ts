import { queryOptions, useQuery } from "@tanstack/react-query";

import { apiGet } from "./client";
import { queryKeys } from "./query-keys";
import { toApiSearchParams, type SearchFilters } from "./search-params";
import { searchServicesResponseSchema, type SearchServicesResponse } from "./search-types";

export function searchServices(
  filters: SearchFilters,
  { signal }: { signal?: AbortSignal } = {},
): Promise<SearchServicesResponse> {
  return apiGet("/search/services", searchServicesResponseSchema, { query: toApiSearchParams(filters), signal });
}

/** Dipakai `useQuery` di client, dan nanti `prefetchQuery` di server saat API asli siap. */
export function searchServicesQueryOptions(filters: SearchFilters) {
  return queryOptions({
    queryKey: queryKeys.search.services(filters),
    queryFn: ({ signal }) => searchServices(filters, { signal }),
    // Satu kali coba ulang; selebihnya pengguna memakai tombol "Coba lagi".
    retry: 1,
  });
}

export function useSearchServices(filters: SearchFilters) {
  return useQuery(searchServicesQueryOptions(filters));
}
