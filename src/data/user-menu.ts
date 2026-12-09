import type { Dictionary } from "@/i18n/dictionaries/en";

/**
 * The address is data; the wording is copy. So the link keeps its `href`
 * here and points at the dictionary for its label, the same split the
 * footer uses (`TranslatedLink` in `./footer.ts`). `labelKey` is typed
 * against the dictionary, so renaming a key in `en.ts` breaks this file
 * rather than rendering an empty menu item.
 */
export interface UserMenuLink {
  labelKey: keyof Dictionary["userMenu"];
  href: string;
}

/**
 * Social used to sit in the navbar as its own icon, which left four icons
 * competing next to the lobby chip. It belongs here: it's a place you go
 * occasionally, not a status you watch — unlike notifications and messages,
 * which carry unread counts and stay in the bar.
 */
export const userMenuLinks: UserMenuLink[] = [
  { labelKey: "myProfile", href: "/profile/me" },
  { labelKey: "social", href: "/social" },
  { labelKey: "settings", href: "/settings" },
  { labelKey: "support", href: "/support" },
];

/** Staff accounts have no player profile — their menu points at the console. */
export const adminMenuLinks: UserMenuLink[] = [
  { labelKey: "adminConsole", href: "/admin" },
];

export const userMenuLegalLinks: UserMenuLink[] = [
  { labelKey: "terms", href: "/terms" },
  { labelKey: "privacy", href: "/privacy" },
];
