import { toProviderQueryString, type ProviderFilters } from "@/lib/api/provider-directory";

/** URL halaman /cari untuk filter tertentu. */
export function searchHref(filters: ProviderFilters): string {
  const qs = toProviderQueryString(filters);
  return qs ? `/cari?${qs}` : "/cari";
}
