import type { Dictionary } from "@/i18n/dictionaries/en";

/**
 * Why a 1–2 star rating was given: the four kinds of bad behaviour
 * respondents met most (proposal, Gambar L2.8). Required for a low rating,
 * never counted in the score; it is a note for moderators.
 * `value` is what `reviews.low_rating_reason` stores.
 */
export const lowRatingReasons = [
  { value: "afk", labelKey: "reasonAfk" },
  { value: "flaming", labelKey: "reasonFlaming" },
  { value: "trolling", labelKey: "reasonTrolling" },
  { value: "verbal_abuse", labelKey: "reasonVerbalAbuse" },
] as const satisfies readonly {
  value: string;
  labelKey: keyof Dictionary["lobby"];
}[];

export type LowRatingReason = (typeof lowRatingReasons)[number]["value"];

/** Longest comment on a rating (`reviews_comment_length` in the database). */
export const RATING_COMMENT_MAX = 300;

/** Ratings at or below this need a reason. */
export const LOW_RATING_MAX = 2;
