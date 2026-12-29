"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import type { OrderStatus } from "@/lib/api/order";
import { useOrderReview, type Review } from "@/lib/api/review";
import { formatDate } from "@/lib/utils/format";

import { StarRating } from "./star-rating";

// Ulasan hanya mungkin ada setelah pesanan selesai. COMPLETED ikut karena REVIEWED menyusul dari BE.
const REVIEWABLE_STATUSES: ReadonlySet<string> = new Set<OrderStatus>(["COMPLETED", "REVIEWED"]);

/** Bagian "Ulasan" di detail pesanan customer. Tidak tampil bila belum ada ulasan. */
export function OrderReview({ orderId, status }: { orderId: string; status: string }) {
  const enabled = REVIEWABLE_STATUSES.has(status);
  const review = useOrderReview(orderId, { enabled });

  if (!enabled || review.data === null) return null;

  return (
    <Card as="section" aria-labelledby="ulasan-title">
      <CardHeader>
        <CardTitle as="h2" id="ulasan-title">
          Ulasan
        </CardTitle>
      </CardHeader>
      <CardContent>
        {review.data ? (
          <ReviewContent review={review.data} />
        ) : review.isPending ? (
          <div role="status" aria-busy="true">
            <span className="sr-only">Memuat ulasan…</span>
            <Skeleton className="h-16" />
          </div>
        ) : (
          <ErrorState title="Gagal memuat ulasan" error={review.error} onRetry={() => void review.refetch()} />
        )}
      </CardContent>
    </Card>
  );
}

/** Komentar dirender sebagai teks biasa, bukan HTML. */
export function ReviewContent({ review }: { review: Review }) {
  return (
    <div className="space-y-2 text-sm">
      <StarRating rating={review.rating} />
      <time dateTime={review.createdAt} className="block text-muted-foreground">
        {formatDate(review.createdAt)}
      </time>
      {review.comment && <p className="whitespace-pre-line break-words text-foreground">{review.comment}</p>}
    </div>
  );
}
