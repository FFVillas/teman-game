import type { Dictionary } from "@/i18n/dictionaries/en";

/**
 * The accounts a player can link, in the order they are shown: the onboarding
 * step offers them and the profile lists them (linked first, then the rest).
 * Linking isn't live yet; there is no `connected_accounts` table.
 *
 * The provider's own name is a proper noun and stays here; the sentence under
 * it is copy, so the entry names the dictionary key instead of holding the
 * words (`captionKey`, typed against `onboarding`).
 */
export type ConnectedProvider = "discord" | "steam" | "riot";

export const connectProviders: {
  id: ConnectedProvider;
  label: string;
  captionKey: keyof Dictionary["onboarding"];
  icon: string;
}[] = [
  {
    id: "discord",
    label: "Discord",
    captionKey: "connectDiscordCaption",
    icon: "/icons/social-discord.svg",
  },
  {
    id: "riot",
    label: "Riot Games",
    captionKey: "connectRiotCaption",
    icon: "/icons/player-riot.svg",
  },
  {
    id: "steam",
    label: "Steam",
    captionKey: "connectSteamCaption",
    icon: "/icons/player-steam.svg",
  },
];
