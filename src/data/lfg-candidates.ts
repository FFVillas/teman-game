/** Minimum-rating choices in the invite picker. */
/**
 * The threshold and how to say it. "Any rating" is its own sentence, but the
 * other three are one sentence with the number in it — so they share
 * `lobby.ratingAndUp` and carry only the number, rather than three near-
 * identical dictionary entries that a translator has to keep in step.
 */
export const reputationFilterOptions: {
  value: number;
  /** The number to put in `lobby.ratingAndUp`; absent means "any rating". */
  rating?: string;
}[] = [
  { value: 0 },
  { value: 3.5, rating: "3.5" },
  { value: 4, rating: "4.0" },
  { value: 4.5, rating: "4.5" },
];
