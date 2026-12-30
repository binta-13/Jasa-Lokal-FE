import type { Review } from "@/lib/api/review";
import { formatDate } from "@/lib/utils/format";

import { ratingLabel } from "./star-rating";

/** Isi satu ulasan dengan rating dalam gelembung. Komentar dirender sebagai teks biasa, bukan HTML. */
export function ReviewNote({ review }: { review: Review }) {
  return (
    <div className="flex gap-4">
      <p className="flex size-14.5 shrink-0 items-center justify-center rounded-[50%_50%_50%_10px] bg-sun text-xl font-extrabold text-sun-foreground">
        <span aria-hidden="true">★{review.rating}</span>
        <span className="sr-only">{ratingLabel(review.rating)}</span>
      </p>
      <div className="flex min-w-0 flex-col justify-center gap-1">
        <time dateTime={review.createdAt} className="text-sm text-muted-foreground">
          {formatDate(review.createdAt)}
        </time>
        {review.comment && <p className="whitespace-pre-line wrap-anywhere">{review.comment}</p>}
      </div>
    </div>
  );
}
