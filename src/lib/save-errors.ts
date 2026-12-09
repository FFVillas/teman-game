import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/format";
import { MAX_PERSONALITY_TAGS, MIN_PERSONALITY_TAGS } from "@/data/profile-options";

/**
 * Why saving part of a profile failed: the picture, the tags, the date of
 * birth. A code, not a sentence, because `lib/` can't know the reader's
 * language; `saveErrorText` picks the words where it is known (the same
 * pattern as `RatingErrorCode` in lib/reviews.ts).
 */
export type SaveErrorCode = keyof Dictionary["saveErrors"];

const AVATAR_MIN_SIDE = 256; // AVATAR_SIZE in lib/avatar.ts

export function saveErrorText(t: Dictionary, code: SaveErrorCode): string {
  return format(t.saveErrors[code], {
    min: MIN_PERSONALITY_TAGS,
    max: MAX_PERSONALITY_TAGS,
    size: AVATAR_MIN_SIDE,
  });
}

/** Thrown by `processAvatar`; `code` says why. */
export class AvatarError extends Error {
  constructor(readonly code: SaveErrorCode) {
    super(code);
    this.name = "AvatarError";
  }
}
