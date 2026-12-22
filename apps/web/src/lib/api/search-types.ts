// SEMENTARA, ganti dengan packages/contracts setelah JK-04.
//
// Kickoff belum mendefinisikan bentuk respons GET /search/services. Field di sini
// hanya diturunkan dari model data di docs/kickoff.md (Service + ProviderProfile).
// Asumsi yang perlu dikonfirmasi BE:
// - Nilai `sort` (relevance, price_asc, price_desc, rating): perlu konfirmasi BE.
// - Item berbentuk nested `provider`, `price` integer rupiah, `ratingAvg` null bila
//   belum ada ulasan.
// - Tanpa gambar dan tanpa total hasil; `meta.nextCursor` untuk pagination (JK-26b).
import { z } from "zod";

export const SEARCH_SORTS = ["relevance", "price_asc", "price_desc", "rating"] as const;
export const searchSortSchema = z.enum(SEARCH_SORTS);
export type SearchSort = z.infer<typeof searchSortSchema>;
export const DEFAULT_SEARCH_SORT: SearchSort = "relevance";

export const priceTypeSchema = z.enum(["FIXED", "HOURLY"]);
export type PriceType = z.infer<typeof priceTypeSchema>;

export const searchServiceItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  priceType: priceTypeSchema,
  price: z.number().int().nonnegative(),
  provider: z.object({
    id: z.string(),
    displayName: z.string(),
    city: z.string(),
    ratingAvg: z.number().min(0).max(5).nullable(),
    ratingCount: z.number().int().nonnegative(),
  }),
});
export type SearchServiceItem = z.infer<typeof searchServiceItemSchema>;

export const searchServicesResponseSchema = z.object({
  data: z.array(searchServiceItemSchema),
  error: z.null(),
  meta: z.object({ nextCursor: z.string().nullable() }),
});
export type SearchServicesResponse = z.infer<typeof searchServicesResponseSchema>;
