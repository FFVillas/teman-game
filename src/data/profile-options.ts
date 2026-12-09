import type { Dictionary } from "@/i18n/dictionaries/en";

// Fixed vocabularies for the profile edit form. Languages and days are
// stored as plain codes/names in the database; the vocabulary lives here so
// adding a language doesn't need a migration.

export const MAX_LANGUAGES = 8;

/**
 * A 1–5 playstyle as the dictionary key for its word, so the sentence is
 * composed where the reader's language is known. `playstyleLabels` in
 * `lib/recommendation.ts` is the English-only version and is not for display.
 */
export const playstyleLabelKeys: (keyof Dictionary["profile"])[] = [
  "veryCasual",
  "casual",
  "balanced",
  "competitive",
  "veryCompetitive",
];

/**
 * Personality tags a player can claim, shared by onboarding and the edit form
 * so the two can't disagree. A teammate raised this from 3 to 5 on purpose
 * ("change limit personality tags in profile").
 *
 * The cap matters since there are ten tags (20261124000000_more_tags.sql):
 * with only five, a player could claim them all and score T = 1 everywhere.
 * The database enforces the same limit (`check_user_tag_count`).
 */
export const MAX_PERSONALITY_TAGS = 5;
/**
 * Three, per the October 2026 proposal revision. Enforced by a deferred
 * constraint trigger too (`20261116000100_user_tag_minimum.sql`), because the
 * tags feed Persamaan 3.14 and a half-filled set would quietly skew T.
 */
export const MIN_PERSONALITY_TAGS = 3;

/**
 * The one list of languages, for profiles, onboarding and lobbies alike.
 * It follows what most sites and games offer (and the regions our games run
 * in: Southeast and East Asia, the Middle East), without regional languages
 * like Javanese or Sundanese: someone who speaks those speaks Indonesian too.
 * Indonesian first, because that is who the app is for. Values are plain
 * names, so a language saved before this list changed still shows and can be
 * removed; nothing needs a migration.
 */
export const languageOptions = [
  "Indonesian",
  "English",
  "Malay",
  "Chinese",
  "Japanese",
  "Korean",
  "Thai",
  "Vietnamese",
  "Filipino",
  "Hindi",
  "Arabic",
  "Turkish",
  "Spanish",
  "Portuguese",
  "French",
  "German",
  "Russian",
] as const;

/** Codes are what the database stores (`profiles.play_days`). */
export const playDayOptions = [
  { code: "mon", label: "Mon" },
  { code: "tue", label: "Tue" },
  { code: "wed", label: "Wed" },
  { code: "thu", label: "Thu" },
  { code: "fri", label: "Fri" },
  { code: "sat", label: "Sat" },
  { code: "sun", label: "Sun" },
] as const;

/**
 * UTC offsets, not country zones — what `profiles.timezone` stores, as
 * "UTC+07:00". An offset is all schedule overlap needs, and play hours are
 * a fixed wall-clock window, so daylight-saving rules don't matter here.
 * Every offset in use today, including the half- and quarter-hour ones.
 */
export const timezoneOptions = [
  "-12:00",
  "-11:00",
  "-10:00",
  "-09:30",
  "-09:00",
  "-08:00",
  "-07:00",
  "-06:00",
  "-05:00",
  "-04:00",
  "-03:30",
  "-03:00",
  "-02:00",
  "-01:00",
  "+00:00",
  "+01:00",
  "+02:00",
  "+03:00",
  "+03:30",
  "+04:00",
  "+04:30",
  "+05:00",
  "+05:30",
  "+05:45",
  "+06:00",
  "+06:30",
  "+07:00",
  "+08:00",
  "+08:45",
  "+09:00",
  "+09:30",
  "+10:00",
  "+10:30",
  "+11:00",
  "+12:00",
  "+12:45",
  "+13:00",
  "+14:00",
].map((offset) => `UTC${offset}`);

/** Indonesia's most common zone (WIB) — the audience this is built for. */
export const DEFAULT_TIMEZONE = "UTC+07:00";

/**
 * The month list is `fields.month1`…`month12` in the dictionary, assembled by
 * `monthLabels()` in `profile/DossierFields.tsx`. It used to be a hardcoded
 * English array here, which could only ever render one language.
 */
