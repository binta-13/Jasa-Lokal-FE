// SEMENTARA, ganti dengan packages/contracts setelah JK-04.
//
// Mengikuti respons BE yang ada sekarang (Jasa-Lokal-BE, catalog-service lewat gateway):
// - GET /api/v1/catalog/services?q&categoryId&providerId -> baris Service apa adanya,
//   `meta: { count }`, tanpa pagination.
// - GET /api/v1/catalog/categories -> daftar Category, dipakai memetakan slug ke id.
// Yang belum ada di BE: data provider (nama, kota, rating), filter kota/harga, sort, dan
// cursor. Filter tersebut tetap dibaca dari URL tetapi belum dikirim ke API.
import { z } from "zod";

export const SEARCH_SORTS = ["relevance", "price_asc", "price_desc", "rating"] as const;
export const searchSortSchema = z.enum(SEARCH_SORTS);
export type SearchSort = z.infer<typeof searchSortSchema>;
export const DEFAULT_SEARCH_SORT: SearchSort = "relevance";

export const priceTypeSchema = z.enum(["FIXED", "HOURLY"]);
export type PriceType = z.infer<typeof priceTypeSchema>;

// Prisma Decimal di-serialisasi sebagai string ("75000" atau "75000.5"). Diubah ke number
// rupiah agar komponen tidak perlu tahu format BE.
const decimalSchema = z
  .union([z.string().regex(/^\d+(\.\d+)?$/), z.number()])
  .transform(Number)
  .pipe(z.number().finite().nonnegative());

export const searchServiceItemSchema = z.object({
  id: z.string(),
  providerId: z.string(),
  categoryId: z.string(),
  title: z.string(),
  description: z.string(),
  priceType: priceTypeSchema,
  price: decimalSchema,
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type SearchServiceItem = z.infer<typeof searchServiceItemSchema>;

export const searchServicesResponseSchema = z.object({
  data: z.array(searchServiceItemSchema),
  error: z.null(),
  meta: z.object({ count: z.number().int().nonnegative() }),
});
export type SearchServicesResponse = z.infer<typeof searchServicesResponseSchema>;

export const categorySchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  parentId: z.string().nullable(),
});
export type Category = z.infer<typeof categorySchema>;

export const categoriesResponseSchema = z.object({
  data: z.array(categorySchema),
  error: z.null(),
  meta: z.object({}),
});
export type CategoriesResponse = z.infer<typeof categoriesResponseSchema>;
