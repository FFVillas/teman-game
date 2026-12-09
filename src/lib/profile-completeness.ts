import type { PlayerProfile } from "@/data/player-profiles";
import type { Dictionary } from "@/i18n/dictionaries/en";

/**
 * What's still missing from a profile, for the owner's own prompt.
 *
 * Only fields the player can actually fill in today count — rank, linked
 * accounts and match history arrive with the Lobby slice, so counting them
 * would mean a profile that can never reach 100%.
 *
 * The order is the order they're nagged about: the two the matchmaking score
 * reads (playstyle → P, tags → T) come first, then what teammates read.
 */
/**
 * Keys, not words: this module can't know the reader's language, so the
 * prompt that draws a gap looks its label and hint up in the dictionary.
 */
export interface ProfileGap {
  key: string;
  labelKey: keyof Dictionary["profile"];
  /** Why it matters, shown under the prompt. */
  hintKey: keyof Dictionary["profile"];
}

export function profileGaps(profile: PlayerProfile): ProfileGap[] {
  const gaps: ProfileGap[] = [];

  if (!profile.playstyle) {
    gaps.push({
      key: "playstyle",
      labelKey: "gapPlaystyle",
      hintKey: "gapPlaystyleHint",
    });
  }
  if (profile.personalityTags.length === 0) {
    gaps.push({
      key: "tags",
      labelKey: "gapTags",
      hintKey: "gapTagsHint",
    });
  }
  if (!profile.dossier.availability) {
    gaps.push({
      key: "availability",
      labelKey: "gapAvailability",
      hintKey: "gapAvailabilityHint",
    });
  }
  if (!profile.dossier.languages) {
    gaps.push({
      key: "languages",
      labelKey: "gapLanguages",
      hintKey: "gapLanguagesHint",
    });
  }
  if (!profile.avatar) {
    gaps.push({
      key: "avatar",
      labelKey: "gapAvatar",
      hintKey: "gapAvatarHint",
    });
  }
  if (!profile.dossier.age) {
    gaps.push({
      key: "age",
      labelKey: "gapAge",
      hintKey: "gapAgeHint",
    });
  }
  if (!profile.dossier.gender) {
    gaps.push({
      key: "gender",
      labelKey: "gapGender",
      hintKey: "gapGenderHint",
    });
  }

  return gaps;
}

export const PROFILE_FIELD_COUNT = 7;

export function profileCompleteness(profile: PlayerProfile): {
  percent: number;
  gaps: ProfileGap[];
} {
  const gaps = profileGaps(profile);
  return {
    percent: Math.round(
      ((PROFILE_FIELD_COUNT - gaps.length) / PROFILE_FIELD_COUNT) * 100
    ),
    gaps,
  };
}
