import { cache } from "react";
import { cookies, headers } from "next/headers";
import { defaultLocale, isLocale, LOCALE_COOKIE, type Locale } from "./config";
import { en, type Dictionary } from "./dictionaries/en";
import { id } from "./dictionaries/id";

/**
 * Reading the language in Server Components.
 *
 * Both functions are `cache`d, so a page that asks in five places still reads
 * the cookie once per request — the same trick `getUserId()` uses.
 */

const dictionaries: Record<Locale, Dictionary> = { en, id };

/**
 * The language for this request: the cookie if the player has chosen one,
 * otherwise a guess from the browser's `Accept-Language`, otherwise
 * Indonesian.
 *
 * The guess only runs when no cookie is set, so it never overrides a choice.
 * It is deliberately crude — it looks for `en` before `id` rather than
 * parsing quality values — because the only thing it decides is which
 * language someone sees before they touch the picker.
 */
export const getLocale = cache(async (): Promise<Locale> => {
  const chosen = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(chosen)) return chosen;

  const accept = (await headers()).get("accept-language")?.toLowerCase() ?? "";
  for (const tag of accept.split(",")) {
    const base = tag.trim().split(/[-;]/)[0];
    if (isLocale(base)) return base;
  }
  return defaultLocale;
});

/** The copy for this request. `const t = await getDictionary()`, then `t.nav.logIn`. */
export const getDictionary = cache(async (): Promise<Dictionary> => {
  return dictionaries[await getLocale()];
});

/** The dictionary for a locale the caller already has. */
export function dictionaryFor(locale: Locale): Dictionary {
  return dictionaries[locale];
}
