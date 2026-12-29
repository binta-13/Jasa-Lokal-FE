// SEMENTARA, pindahkan ke packages/contracts setelah JK-04.
//
// Kontrak review-service BE lewat gateway (/api/v1/review/reviews). Status pesanan (REVIEWED) dan
// rating provider diperbarui BE lewat message broker, jadi menyusul setelah ulasan tersimpan.
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { ApiError, apiGet } from "./client";
import { queryKeys } from "./query-keys";

// Sengaja longgar: hanya field yang dipakai FE.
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
