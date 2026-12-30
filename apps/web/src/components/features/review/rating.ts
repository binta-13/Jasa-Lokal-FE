export const RATING_VALUES = [1, 2, 3, 4, 5] as const;

export const ratingLabel = (rating: number) => `${rating} dari ${RATING_VALUES.length} bintang`;
