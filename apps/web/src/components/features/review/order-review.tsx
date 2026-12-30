"use client";

import { useEffect, useRef } from "react";

import { REVIEW_SECTION_ID } from "@/components/features/order/order-views";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import type { OrderStatus } from "@/lib/api/order";
import { useOrderReview } from "@/lib/api/review";

import { ReviewForm } from "./review-form";
import { ReviewNote } from "./review-note";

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
    <section
      id={REVIEW_SECTION_ID}
      aria-labelledby="ulasan-title"
      // Merah error dan garis tepi field digelapkan: warna bawaannya kurang kontras di atas kuning.
      className="space-y-4.5 rounded-3xl bg-sun p-5 text-sun-foreground [--destructive:var(--accent-foreground)] [--input:var(--foreground)] md:p-7"
    >
      {/* scroll-mt: tidak tertutup header dasbor yang sticky. */}
      <h2
        id="ulasan-title"
        ref={headingRef}
        tabIndex={-1}
        className="scroll-mt-24 rounded-sm text-2xl leading-tight font-extrabold tracking-tight focus:outline-hidden focus-visible:ring-3 focus-visible:ring-foreground md:text-3xl"
      >
        Ulasan
      </h2>
      {review.data ? (
        <div className="rounded-2xl bg-background p-5 text-foreground">
          <ReviewNote review={review.data} />
        </div>
      ) : canReview ? (
        <ReviewForm orderId={orderId} onLoadReview={loadReview} onDone={focusHeading} />
      ) : review.isPending ? (
        <div role="status" aria-busy="true">
          <span className="sr-only">Memuat ulasan…</span>
          <Skeleton className="h-24" />
        </div>
      ) : (
        <ErrorState title="Gagal memuat ulasan" error={review.error} onRetry={() => void review.refetch()} />
      )}
    </section>
  );
}
