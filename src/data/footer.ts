import type { Dictionary } from "@/i18n/dictionaries/en";

export interface FooterLink {
  label: string;
  href: string;
}

/**
 * A link whose wording is translated: the address stays here, the words live
 * in the dictionary. `labelKey` is typed against `footer`, so renaming a key
 * in the dictionary breaks this file rather than printing "undefined".
 *
 * Game names and social network names are **not** in here — they are proper
 * nouns and read the same in every language, so they keep plain labels.
 */
export interface TranslatedLink {
  labelKey: keyof Dictionary["footer"];
  href: string;
}

export interface SocialLink {
  label: string;
  href: string;
  icon: string;
  iconWidth: number;
  iconHeight: number;
  bg: string;
}

export const footerGameLinks: FooterLink[] = [
  { label: "League of Legends", href: "/lfg/league-of-legends" },
  { label: "Valorant", href: "/lfg/valorant" },
  { label: "Counter-Strike 2", href: "/lfg/counter-strike-2" },
  { label: "Mobile Legends", href: "/lfg/mobile-legends" },
  { label: "Free Fire", href: "/lfg/free-fire" },
  { label: "PUBG Mobile", href: "/lfg/pubg-mobile" },
];

export const footerCompanyLinks: TranslatedLink[] = [
  { labelKey: "aboutUs", href: "#" },
  { labelKey: "tournaments", href: "#" },
  { labelKey: "community", href: "#" },
  { labelKey: "support", href: "/support" },
];

export const socialLinks: SocialLink[] = [
  { label: "Discord", href: "https://discord.gg/sx8gWPsTC", icon: "/icons/social-discord.svg", iconWidth: 20, iconHeight: 16, bg: "bg-discord" },
  { label: "Twitter", href: "#", icon: "/icons/social-twitter.svg", iconWidth: 16, iconHeight: 16, bg: "bg-twitter" },
  { label: "Twitch", href: "#", icon: "/icons/social-twitch.svg", iconWidth: 16, iconHeight: 16, bg: "bg-twitch" },
];

export const legalLinks: TranslatedLink[] = [
  { labelKey: "privacyPolicy", href: "/privacy" },
  { labelKey: "termsOfService", href: "/terms" },
  { labelKey: "cookiePolicy", href: "#" },
];

/**
 * The two disclaimers under the logo moved into the dictionary
 * (`footer.riotDisclaimer`, `footer.independenceDisclaimer`), because they
 * have to be readable in whichever language the player picked.
 *
 * The first is Riot's required wording for products that use its properties
 * (developer.riotgames.com/policies/general). **Translate its meaning
 * exactly** — it is a legal notice, not marketing copy — and never add
 * "compliant" or "partner" claims to either one: we are not a registered
 * partner of any publisher.
 */
