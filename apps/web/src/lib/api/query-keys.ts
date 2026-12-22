import { normalizeSearchFilters, type SearchFilters } from "./search-params";

/**
 * Query key terpusat. Filter dinormalisasi agar URL yang setara
 * (mis. `/cari` dan `/cari?sort=relevance`) memakai cache yang sama.
 */
export const queryKeys = {
  auth: {
    me: ["auth", "me"] as const,
  },
  search: {
    all: ["search"] as const,
    services: (filters: SearchFilters) => ["search", "services", normalizeSearchFilters(filters)] as const,
  },
};
