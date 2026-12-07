/**
 * Two languages, chosen by the player, remembered in a cookie.
 *
 * **The locale is never in the URL.** A `/[locale]/` segment is the usual way
 * to do this, but it would restructure all 45 routes and break everything that
 * matches a path: `src/proxy.ts`'s onboarding gate and its exempt list,
 * `sanitizeNextPath`, the section-origin tracker, the service worker's
 * precache, the `href` already stored on thousands of `notifications` rows,
 * and the redirect URLs registered with Google and Discord. A cookie changes
 * the language without touching a single address.
 */

export const locales = ["id", "en"] as const;

export type Locale = (typeof locales)[number];

/**
 * Indonesian by default: the target user is an Indonesian player (BAB 1,
 * Ruang Lingkup). English is there for anyone else, and for examiners.
 */
export const defaultLocale: Locale = "id";

export const LOCALE_COOKIE = "tg-locale";

/** A year — long enough that nobody has to pick twice. */
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function isLocale(value: string | undefined): value is Locale {
  return value !== undefined && (locales as readonly string[]).includes(value);
}

/** What the picker shows. Each language is named in itself, never translated. */
export const localeNames: Record<Locale, string> = {
  id: "Bahasa Indonesia",
  en: "English",
};

/** The short form, for the compact picker in the footer. */
export const localeShortNames: Record<Locale, string> = {
  id: "ID",
  en: "EN",
};
