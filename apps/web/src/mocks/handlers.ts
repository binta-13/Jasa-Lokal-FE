// Handler MSW untuk endpoint yang belum ada di BE. Origin memakai wildcard agar tidak
// bergantung pada NEXT_PUBLIC_API_URL. Pagination belum ada (JK-26b): nextCursor null.
import { http, HttpResponse } from "msw";

import { parseSearchFilters, type SearchFilters } from "@/lib/api/search-params";
import type { SearchServiceItem } from "@/lib/api/search-types";

import { mockServices, type MockService } from "./fixtures/services";

/** Untuk uji manual kondisi error: cari dengan kata kunci ini. */
export const MOCK_ERROR_QUERY = "error";

function matches(service: MockService, filters: SearchFilters): boolean {
  const q = filters.q?.toLowerCase();
  if (q && !`${service.title} ${service.provider.displayName}`.toLowerCase().includes(q)) return false;
  if (filters.category && service.categorySlug !== filters.category) return false;
  if (filters.city && service.provider.city.toLowerCase() !== filters.city.toLowerCase()) return false;
  if (filters.minPrice !== undefined && service.price < filters.minPrice) return false;
  if (filters.maxPrice !== undefined && service.price > filters.maxPrice) return false;
  return true;
}

function compare(sort: SearchFilters["sort"]) {
  return (a: MockService, b: MockService): number => {
    switch (sort) {
      case "price_asc":
        return a.price - b.price;
      case "price_desc":
        return b.price - a.price;
      case "rating":
        // Belum ada rating di urutan terakhir.
        return (b.provider.ratingAvg ?? -1) - (a.provider.ratingAvg ?? -1);
      case "relevance":
        return 0;
    }
  };
}

// Hanya field kontrak; `categorySlug` tidak ikut ke respons.
const toItem = ({ id, title, priceType, price, provider }: MockService): SearchServiceItem => ({
  id,
  title,
  priceType,
  price,
  provider,
});

export const handlers = [
  http.get("*/search/services", ({ request }) => {
    const filters = parseSearchFilters(new URL(request.url).searchParams);

    if (filters.q === MOCK_ERROR_QUERY) {
      return HttpResponse.json(
        { data: null, error: { code: "INTERNAL_ERROR", message: "Simulasi error dari mock." }, meta: null },
        { status: 500 },
      );
    }

    const data = mockServices
      .filter((service) => matches(service, filters))
      .sort(compare(filters.sort))
      .map(toItem);
    return HttpResponse.json({ data, error: null, meta: { nextCursor: null } });
  }),
];
