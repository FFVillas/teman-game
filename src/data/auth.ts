import type { Dictionary } from "@/i18n/dictionaries/en";

type PanelKey = keyof Dictionary["auth"]["panel"];

export interface OAuthProvider {
  /** Matches the `provider` column on `connected_accounts` in the thesis ERD. */
  id: "discord" | "google";
  label: string;
  icon: string;
  iconWidth: number;
  iconHeight: number;
}

/**
 * Discord leads deliberately: 63.8% of survey respondents already
 * coordinate voice comms there, and lobbies are specced to carry a
 * Discord link. See docs/thesis-spec.md.
 */
export const oauthProviders: OAuthProvider[] = [
  {
    id: "discord",
    label: "Discord",
    icon: "/icons/social-discord.svg",
    iconWidth: 20,
    iconHeight: 16,
  },
  {
    id: "google",
    label: "Google",
    icon: "/icons/auth-google.svg",
    iconWidth: 18,
    iconHeight: 18,
  },
];

/**
 * One card in the auth panel's card row.
 *
 * Only the icon is data; the words are copy, so the card names the
 * dictionary entry to read instead of holding the text. `PanelKey` is
 * `keyof Dictionary["auth"]["panel"]`, so a renamed key fails the build here
 * rather than rendering a blank card.
 */
export interface AuthPanelCard {
  titleKey: PanelKey;
  captionKey?: PanelKey;
  /** Required when the panel's badge mode is "icon". */
  icon?: string;
}

export interface AuthPanelContent {
  headingKey: PanelKey;
  descriptionKey: PanelKey;
  cards: AuthPanelCard[];
  /** Index of the card to highlight; omit to render them evenly. */
  activeCard?: number;
  /**
   * "number" for a sequence the user works through, "icon" for parallel
   * items. Don't number things that aren't ordered — it implies steps.
   */
  badge: "number" | "icon";
}

/**
 * Signup shows the real onboarding sequence — the rank/role step maps to
 * `user_game_mapping` in the ERD, which the matchmaking score needs
 * before it can rank anything. See docs/thesis-spec.md.
 */
export const signupPanel: AuthPanelContent = {
  headingKey: "signupHeading",
  descriptionKey: "signupDescription",
  badge: "number",
  activeCard: 0,
  cards: [
    { titleKey: "createAccountTitle", captionKey: "createAccountCaption" },
    { titleKey: "addGamesTitle", captionKey: "addGamesCaption" },
    { titleKey: "joinTeamTitle", captionKey: "joinTeamCaption" },
  ],
};

export const loginPanel: AuthPanelContent = {
  headingKey: "loginHeading",
  descriptionKey: "loginDescription",
  badge: "icon",
  cards: [
    {
      titleKey: "openLobbiesTitle",
      captionKey: "openLobbiesCaption",
      icon: "/icons/auth-lobbies.svg",
    },
    {
      titleKey: "reputationTitle",
      captionKey: "reputationCaption",
      icon: "/icons/auth-reputation.svg",
    },
    {
      titleKey: "invitesTitle",
      captionKey: "invitesCaption",
      icon: "/icons/auth-invites.svg",
    },
  ],
};

/**
 * Addresses only. The wording of both links is `userMenu.terms` and
 * `userMenu.privacy` in the dictionary, so the signup checkbox reads the
 * same names the account menu uses.
 */
export const authLegal = {
  termsHref: "/terms",
  privacyHref: "/privacy",
};
