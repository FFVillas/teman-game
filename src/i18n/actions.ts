"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, isLocale } from "./config";

/**
 * Remembers the language the player picked.
 *
 * A Server Action rather than `document.cookie`: the cookie is written where
 * `src/i18n/server.ts` reads it, in one place, and `revalidatePath` drops the
 * router cache so every already-rendered Server Component comes back in the
 * new language instead of being served from cache in the old one.
 *
 * Not `HttpOnly` or `Secure`-only — a language choice is not a secret, and the
 * cookie has to survive on `http://localhost` during development.
 */
export async function setLocale(value: string): Promise<void> {
  if (!isLocale(value)) return;

  (await cookies()).set(LOCALE_COOKIE, value, {
    path: "/",
    maxAge: LOCALE_COOKIE_MAX_AGE,
    sameSite: "lax",
  });

  // "layout" because the language reaches the page through the root layout.
  revalidatePath("/", "layout");
}
