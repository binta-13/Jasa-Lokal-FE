export const RATING_VALUES = [1, 2, 3, 4, 5] as const;

export const ratingLabel = (rating: number) => `${rating} dari ${RATING_VALUES.length} bintang`;

/** Bintang terisi dan kosong berbeda bentuk (★/☆), tidak hanya warnanya. */
export function StarRating({ rating }: { rating: number }) {
  return (
    <p className="text-lg leading-none text-primary">
      <span aria-hidden="true">{RATING_VALUES.map((value) => (value <= rating ? "★" : "☆")).join("")}</span>
      <span className="sr-only">{ratingLabel(rating)}</span>
    </p>
  );
}
