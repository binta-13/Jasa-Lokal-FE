import type { ProviderFilters } from "./provider-directory";
import type { OrderRole } from "./order";
import { normalizeSearchFilters, type SearchFilters } from "./search-params";

/**
 * Query key terpusat. Filter dinormalisasi agar URL yang setara
 * (mis. `/cari` dan `/cari?sort=relevance`) memakai cache yang sama.
 */
export const queryKeys = {
  auth: {
    me: ["auth", "me"] as const,
  },
  catalog: {
    categories: ["catalog", "categories"] as const,
    providerServices: (providerId: string) => ["catalog", "services", { providerId }] as const,
    // Keduanya di bawah ["catalog", "services"] agar ikut di-invalidate mutasi layanan.
    myServices: ["catalog", "services", "mine"] as const,
    service: (id: string) => ["catalog", "services", "detail", id] as const,
  },
  order: {
    /** Prefix semua daftar pesanan (tiap `as` dan `page`), untuk invalidasi. */
    lists: ["order", "list"] as const,
    list: (as: OrderRole, page: number) => ["order", "list", { as, page }] as const,
    detail: (id: string) => ["order", "detail", id] as const,
  },
  provider: {
    /** Prefix profil sendiri dan direktori publik, untuk invalidasi. */
    all: ["provider"] as const,
    me: ["provider", "me"] as const,
    list: (filters: ProviderFilters) => ["provider", "list", filters] as const,
    detail: (id: string) => ["provider", "detail", id] as const,
    categories: ["provider", "categories"] as const,
  },
  review: {
    order: (orderId: string) => ["review", "order", orderId] as const,
    /** Prefix daftar ulasan semua provider, untuk invalidasi. */
    providers: ["review", "provider"] as const,
    provider: (providerId: string) => ["review", "provider", providerId] as const,
  },
  search: {
    all: ["search"] as const,
    services: (filters: SearchFilters) => ["search", "services", normalizeSearchFilters(filters)] as const,
  },
};
