"use client";

import { useEffect, useRef } from "react";

import { CardsSkeleton } from "@/components/features/dashboard/query-state";
import { ReviewContent } from "@/components/features/review/review-content";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { useProviderReviews, type ProviderReviewsPage, type Review } from "@/lib/api/review";

/** Ulasan publik provider, terbaru dulu. Gagal memuat hanya berdampak pada bagian ini. */
export function ProviderReviews({ providerId }: { providerId: string }) {
  const reviews = useProviderReviews(providerId);

  let content;
  // Data dicek lebih dulu: gagal memuat halaman berikutnya tidak menghapus daftar.
  if (reviews.data) content = <ReviewList query={reviews} pages={reviews.data.pages} />;
  else if (reviews.isPending) content = <CardsSkeleton count={2} />;
  else
    content = (
      <ErrorState title="Gagal memuat ulasan" error={reviews.error} onRetry={() => void reviews.refetch()} />
    );

  return (
    <section aria-labelledby="ulasan-title" className="space-y-4">
      <h2 id="ulasan-title" className="text-lg font-semibold text-foreground">
        Ulasan
      </h2>
      {content}
    </section>
  );
}

/** Ulasan baru menggeser halaman, jadi halaman berikutnya bisa memuat ulasan yang sudah tampil. */
function uniqueReviews(pages: ProviderReviewsPage[]): Review[] {
  return [...new Map(pages.flatMap((page) => page.items).map((review) => [review.reviewId, review])).values()];
}

type ReviewListProps = { query: ReturnType<typeof useProviderReviews>; pages: ProviderReviewsPage[] };

function ReviewList({ query, pages }: ReviewListProps) {
  const { hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = query;
  const items = uniqueReviews(pages);
  const count = items.length;
  const listRef = useRef<HTMLUListElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  // Ref, bukan isFetchingNextPage: dua klik di tick yang sama sama-sama melihat state lama.
  const loadingRef = useRef(false);
  /** Indeks ulasan baru pertama yang menunggu fokus. */
  const focusIndexRef = useRef<number | null>(null);

  // Tombol bisa hilang di halaman terakhir, jadi fokus pindah ke ulasan baru pertama. Tidak direbut
  // bila pengguna sudah pindah ke elemen lain.
  useEffect(() => {
    const index = focusIndexRef.current;
    if (index === null || count <= index) return;
    focusIndexRef.current = null;
    const focused = document.activeElement;
    if (focused && focused !== document.body && focused !== buttonRef.current) return;
    (listRef.current?.children[index] as HTMLElement | undefined)?.focus();
  }, [count]);

  if (count === 0) {
    return (
      <EmptyState title="Belum ada ulasan untuk ditampilkan" description="Ulasan dari customer akan tampil di sini." />
    );
  }

  const loadMore = async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    focusIndexRef.current = count;
    try {
      const { isError } = await fetchNextPage();
      if (isError) focusIndexRef.current = null;
    } finally {
      loadingRef.current = false;
    }
  };

  const failed = isFetchNextPageError && !isFetchingNextPage;
  return (
    <>
      <ul ref={listRef} aria-label="Daftar ulasan" className="grid gap-4">
        {items.map((review) => (
          <Card
            as="li"
            key={review.reviewId}
            tabIndex={-1}
            className="min-w-0 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <CardContent className="pt-4 sm:pt-6">
              <ReviewContent review={review} />
            </CardContent>
          </Card>
        ))}
      </ul>
      <p role="status" className="text-sm text-muted-foreground">
        Menampilkan {count} dari {Math.max(count, pages.at(-1)?.total ?? 0)} ulasan
      </p>
      {failed && (
        <p role="alert" className="text-sm text-destructive">
          Gagal memuat ulasan lainnya.
        </p>
      )}
      {hasNextPage && (
        // Tidak dinonaktifkan saat memuat agar fokus keyboard tidak hilang.
        <Button ref={buttonRef} variant="outline" aria-busy={isFetchingNextPage} onClick={() => void loadMore()}>
          {isFetchingNextPage ? "Memuat…" : failed ? "Coba lagi" : "Muat lainnya"}
        </Button>
      )}
    </>
  );
}
