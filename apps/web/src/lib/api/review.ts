// SEMENTARA, pindahkan ke packages/contracts setelah JK-04.
//
// Kontrak review-service BE lewat gateway (/api/v1/review/reviews). Status pesanan (REVIEWED) dan
// rating provider diperbarui BE lewat message broker, jadi menyusul setelah ulasan tersimpan.
import { infiniteQueryOptions, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { ApiError, apiGet, apiRequest } from "./client";
import { queryKeys } from "./query-keys";

// Sengaja longgar: hanya field yang dipakai FE. customerId dan orderId dari BE dibuang saat parse,
// jadi tidak masuk cache maupun HTML hasil SSR halaman publik.
const reviewSchema = z.object({
  reviewId: z.string(),
  rating: z.number(),
  comment: z.string().nullish(),
  createdAt: z.string(),
});
export type Review = z.infer<typeof reviewSchema>;

const reviewResponseSchema = z.object({ data: reviewSchema, error: z.null(), meta: z.object({}) });

/** Ulasan satu pesanan, atau `null` bila belum ada. BE hanya melayani customer pemilik pesanan. */
export async function fetchOrderReview(
  orderId: string,
  { signal }: { signal?: AbortSignal } = {},
): Promise<Review | null> {
  try {
    const path = `/api/v1/review/reviews/order/${encodeURIComponent(orderId)}`;
    return (await apiGet(path, reviewResponseSchema, { signal })).data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export function useOrderReview(orderId: string, { enabled }: { enabled: boolean }) {
  return useQuery({
    queryKey: queryKeys.review.order(orderId),
    queryFn: ({ signal }) => fetchOrderReview(orderId, { signal }),
    enabled,
    // Ulasan bisa dibuat dari tab atau perangkat lain.
    staleTime: 0,
    retry: 1,
  });
}

export type CreateReviewInput = {
  orderId: string;
  /** Bilangan bulat 1-5. */
  rating: number;
  /** Tidak dikirim bila kosong. */
  comment?: string;
};

export async function createReview(input: CreateReviewInput): Promise<Review> {
  const response = await apiRequest("/api/v1/review/reviews", reviewResponseSchema, { method: "POST", body: input });
  return response.data;
}

export function useCreateReview() {
  const queryClient = useQueryClient();
  // Sengaja tidak ditunggu: ulasan sudah tersimpan walau muat ulang pesanan lambat atau gagal.
  const refreshOrder = (orderId: string) => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.order.detail(orderId) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.order.lists });
  };

  return useMutation({
    mutationFn: createReview,
    retry: false,
    // Default "online" menahan mutasi saat offline lalu mengirimnya sendiri ketika online lagi.
    networkMode: "always",
    onSuccess: async (review, { orderId }) => {
      const queryKey = queryKeys.review.order(orderId);
      // GET yang masih berjalan bisa menjawab 404 lama dan menimpa ulasan yang baru dibuat.
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData<Review | null>(queryKey, review);
      refreshOrder(orderId);
      void queryClient.invalidateQueries({ queryKey: queryKeys.review.providers });
    },
    onError: (error, { orderId }) => {
      // Ulasan (mungkin) sudah ada, jadi status pesanan di layar bisa sudah usang.
      if (error instanceof ApiError && (error.code === "REVIEW_EXISTS" || error.code === "INVALID_RESPONSE")) {
        refreshOrder(orderId);
      }
    },
  });
}

export const PROVIDER_REVIEWS_PAGE_SIZE = 10;

const providerReviewsResponseSchema = z.object({
  data: z.array(reviewSchema),
  error: z.null(),
  meta: z.object({
    total: z.number().int().nonnegative(),
    page: z.number().int().positive(),
    pageSize: z.number().int().positive(),
  }),
});

export type ProviderReviewsPage = { items: Review[]; total: number; page: number; pageSize: number };

/** Satu halaman ulasan publik provider, terbaru dulu. */
export async function fetchProviderReviews(
  providerId: string,
  page: number,
  { signal }: { signal?: AbortSignal } = {},
): Promise<ProviderReviewsPage> {
  const path = `/api/v1/review/reviews/provider/${encodeURIComponent(providerId)}`;
  const { data, meta } = await apiGet(path, providerReviewsResponseSchema, {
    query: new URLSearchParams({ page: String(page), pageSize: String(PROVIDER_REVIEWS_PAGE_SIZE) }),
    signal,
  });
  return { items: data, ...meta };
}

/** Dipakai `prefetchInfiniteQuery` di server (SSR) dan `useInfiniteQuery` di client dengan key yang sama. */
export function providerReviewsQueryOptions(providerId: string) {
  return infiniteQueryOptions({
    queryKey: queryKeys.review.provider(providerId),
    queryFn: ({ pageParam, signal }) => fetchProviderReviews(providerId, pageParam, { signal }),
    initialPageParam: 1,
    // Halaman kosong menghentikan paginasi walau `total` belum tercapai.
    getNextPageParam: ({ items, total, page, pageSize }) =>
      items.length > 0 && page * pageSize < total ? page + 1 : undefined,
    retry: 1,
  });
}

export function useProviderReviews(providerId: string) {
  return useInfiniteQuery(providerReviewsQueryOptions(providerId));
}
