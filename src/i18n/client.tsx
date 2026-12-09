"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Locale } from "./config";
import type { Dictionary } from "./dictionaries/en";

/**
 * Reading the language in Client Components.
 *
 * The provider is seeded by the root layout, which is a Server Component and
 * has already read the cookie — so the first render on the server and the
 * first render in the browser use the same language and nothing flickers.
 *
 * Only the **active** dictionary crosses to the browser, never both.
 */

interface LocaleValue {
  locale: Locale;
  t: Dictionary;
}

const LocaleContext = createContext<LocaleValue | null>(null);

export function LocaleProvider({
  locale,
  dictionary,
  children,
}: {
  locale: Locale;
  dictionary: Dictionary;
  children: ReactNode;
}) {
  return (
    <LocaleContext.Provider value={{ locale, t: dictionary }}>
      {children}
    </LocaleContext.Provider>
  );
}

/**
 * The copy, in a Client Component: `const t = useT()`, then `t.nav.logIn`.
 *
 * Throws rather than falling back to English if the provider is missing. A
 * silent fallback is exactly the failure this whole setup exists to prevent —
 * it would show English to an Indonesian player and nobody would notice.
 */
export function useT(): Dictionary {
  const value = useContext(LocaleContext);
  if (!value) {
    throw new Error("useT must be used inside <LocaleProvider> (root layout)");
  }
  return value.t;
}

/** The active language code, for the picker and for `lang` attributes. */
export function useLocale(): Locale {
  const value = useContext(LocaleContext);
  if (!value) {
    throw new Error("useLocale must be used inside <LocaleProvider>");
  }
  return value.locale;
}
