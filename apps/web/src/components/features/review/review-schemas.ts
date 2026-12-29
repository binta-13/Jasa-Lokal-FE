import { z } from "zod";

import type { CreateReviewInput } from "@/lib/api/review";

// SEMENTARA: batas disalin dari validasi BE. Pindahkan ke packages/contracts saat JK-04.
export const COMMENT_MAX = 2000;

export const reviewFormSchema = z.object({
  // Nilai radio selalu string; belum dipilih berarti null.
  rating: z.enum(["1", "2", "3", "4", "5"], { error: "Pilih rating 1 sampai 5 bintang." }).transform(Number),
  comment: z.string().trim().max(COMMENT_MAX, `Komentar maksimal ${COMMENT_MAX} karakter.`),
});

/** Nilai mentah di form (sebelum trim). */
export type ReviewFormInput = z.input<typeof reviewFormSchema>;
/** Nilai setelah validasi. */
export type ReviewFormValues = z.output<typeof reviewFormSchema>;

export function toCreateReviewInput({ rating, comment }: ReviewFormValues, orderId: string): CreateReviewInput {
  return { orderId, rating, ...(comment ? { comment } : {}) };
}
