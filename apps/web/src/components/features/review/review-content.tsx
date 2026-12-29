import type { Review } from "@/lib/api/review";
import { formatDate } from "@/lib/utils/format";

import { StarRating } from "./star-rating";

/** Isi satu ulasan. Komentar dirender sebagai teks biasa, bukan HTML. */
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
