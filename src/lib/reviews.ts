import type { SupabaseClient } from "@supabase/supabase-js";
import type { LowRatingReason } from "@/data/review-options";
import type { Dictionary } from "@/i18n/dictionaries/en";

/**
 * Rating a teammate after a completed lobby, through `submit_review`
 * (20261116000200_reviews.sql). The database enforces every rule: the lobby
 * ended after at least the minimum (`app_setting.min_lobby_minutes`), both people played in it, one rating per
 * teammate, and a reason for 1–2 stars.
 */

export interface ReviewInput {
  lobbyId: string;
  rateeId: string;
  stars: number;
  reason: LowRatingReason | null;
  tagIds: number[];
}

/**
 * A code, not a sentence: this module can't know the reader's language.
 * `ratingErrorText` picks the words where it is known.
 */
export type RatingErrorCode = keyof Dictionary["ratingErrors"];

function reviewErrorCode(error: {
  code?: string;
  message?: string;
}): RatingErrorCode {
  const text = error.message ?? "";
  if (error.code === "23505") return "already_rated";
  if (text.includes("cannot_review")) return "cannot_review";
  if (text.includes("reviews_low_rating_needs_reason")) return "needs_reason";
  if (text.includes("not_signed_in")) return "not_signed_in";
  return "unknown";
}

export function ratingErrorText(t: Dictionary, code: RatingErrorCode): string {
  return t.ratingErrors[code];
}

/** Returns an error code, or null when the rating was saved. */
export async function submitReview(
  supabase: SupabaseClient,
  input: ReviewInput,
): Promise<RatingErrorCode | null> {
  const { error } = await supabase.rpc("submit_review", {
    p_lobby: input.lobbyId,
    p_ratee: input.rateeId,
    p_stars: input.stars,
    p_reason: input.reason,
    p_tag_ids: input.tagIds.length > 0 ? input.tagIds : null,
  });
  return error ? reviewErrorCode(error) : null;
}
