import type { Dictionary } from "@/i18n/dictionaries/en";

/**
 * Landing page structure. The words are in `t.landing` (both languages);
 * this file keeps only what doesn't translate: icons, sizes, links, and which
 * dictionary entry each piece reads.
 *
 * Written for players, not for the thesis. Keep it plain: what the site is,
 * which game you play, how it works, why bother. Research findings, survey
 * percentages and the scoring formula belong in the proposal — a visitor
 * deciding whether to sign up doesn't need them.
 *
 * Also: no invented metrics ("10M+ gamers", "4.2k online"). There are no
 * users yet, and made-up numbers are the fastest way to look untrustworthy
 * on a site whose whole pitch is trust.
 */

type LandingKey = keyof Dictionary["landing"];

export interface Step {
  titleKey: LandingKey;
  descriptionKey: LandingKey;
}

export const howItWorks: Step[] = [
  { titleKey: "step1Title", descriptionKey: "step1Description" },
  { titleKey: "step2Title", descriptionKey: "step2Description" },
  { titleKey: "step3Title", descriptionKey: "step3Description" },
];

export interface ValuePoint {
  icon: string;
  iconWidth: number;
  iconHeight: number;
  titleKey: LandingKey;
  descriptionKey: LandingKey;
}

export const valuePoints: ValuePoint[] = [
  {
    icon: "/icons/feature-filters.svg",
    iconWidth: 20,
    iconHeight: 20,
    titleKey: "value1Title",
    descriptionKey: "value1Description",
  },
  {
    icon: "/icons/feature-verified.svg",
    iconWidth: 25,
    iconHeight: 20,
    titleKey: "value2Title",
    descriptionKey: "value2Description",
  },
  {
    icon: "/icons/feature-chat.svg",
    iconWidth: 25,
    iconHeight: 20,
    titleKey: "value3Title",
    descriptionKey: "value3Description",
  },
];

export const finalCtaLinks = {
  primary: "/signup",
  secondary: "/lfg/valorant",
};
