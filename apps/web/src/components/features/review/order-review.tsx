"use client";

import { useEffect, useRef } from "react";

import { REVIEW_SECTION_ID } from "@/components/features/order/order-views";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import type { OrderStatus } from "@/lib/api/order";
import { useOrderReview, type Review } from "@/lib/api/review";
import { formatDate } from "@/lib/utils/format";

import { ReviewForm } from "./review-form";
import { StarRating } from "./star-rating";

// Ulasan hanya mungkin ada setelah pesanan selesai. COMPLETED ikut karena REVIEWED menyusul dari BE.
const REVIEWABLE_STATUSES: ReadonlySet<string> = new Set<OrderStatus>(["COMPLETED", "REVIEWED"]);

/** Bagian "Ulasan" di detail pesanan customer: ulasan yang ada, atau form bila pesanan COMPLETED. */
export function OrderReview({ orderId, status }: { orderId: string; status: string }) {
  const enabled = REVIEWABLE_STATUSES.has(status);
  const review = useOrderReview(orderId, { enabled });

  const headingRef = useRef<HTMLHeadingElement>(null);

  const canReview = review.data === null && status === ("COMPLETED" satisfies OrderStatus);
  // Error tetap tampil: ulasan yang diketahui ada bisa saja gagal dimuat.
  const visible = enabled && (review.data !== null || canReview || review.isError);

  // Bagian ini baru ada setelah data dimuat, jadi browser tidak menemukan #ulasan saat navigasi.
  useEffect(() => {
    if (visible && window.location.hash === `#${REVIEW_SECTION_ID}`) headingRef.current?.focus();
  }, [visible]);

  if (!visible) return null;

  const loadReview = async () => Boolean((await review.refetch()).data);
  /** Form hilang setelah selesai. Fokus tidak direbut bila pengguna sudah pindah ke luar bagian ini. */
  const focusHeading = () => {
    const focused = document.activeElement;
    const section = headingRef.current?.closest("section");
    if (!focused || focused === document.body || section?.contains(focused)) headingRef.current?.focus();
  };

  return (
    <Card as="section" id={REVIEW_SECTION_ID} aria-labelledby="ulasan-title">
      <CardHeader>
        {/* scroll-mt: tidak tertutup header dasbor yang sticky. */}
        <CardTitle
          as="h2"
          id="ulasan-title"
          ref={headingRef}
          tabIndex={-1}
          className="scroll-mt-24 rounded-sm focus:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          Ulasan
        </CardTitle>
      </CardHeader>
      <CardContent>
        {review.data ? (
          <ReviewContent review={review.data} />
        ) : canReview ? (
          <ReviewForm orderId={orderId} onLoadReview={loadReview} onDone={focusHeading} />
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
