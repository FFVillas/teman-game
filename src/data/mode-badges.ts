import type { Dictionary } from "@/i18n/dictionaries/en";
import type { LfgTeam } from "./lfg-teams";

/**
 * Shorter names for the lobby card's mode badge, which sits on a 128px-wide
 * cover and must stay on one line. Only modes whose full name doesn't fit are
 * listed; everywhere else (the lobby page, the form) shows the full name.
 * Keyed by `game_modes.value`.
 */
const shortNames: Record<string, string> = {
  "ranked-solo-duo": "Solo/Duo",
  "team-deathmatch": "TDM",
  "ultimate-arena": "Arena",
  "classic-squad": "Squad",
  arcade: "Arcade",
  "clash-squad-ranked": "CS Ranked",
  "br-duo": "BR Duo",
  "br-squad": "BR Squad",
  "br-ranked-duo": "Ranked Duo",
  "br-ranked-squad": "Ranked Squad",
};

export function modeBadgeLabel(value: string | undefined, label: string): string {
  return (value && shortNames[value]) ?? label;
}

/**
 * The badge's colour, plus the dictionary key for its fallback wording.
 *
 * A real lobby shows its mode's **own name** ("Competitive", "Premier"),
 * which is the game's word and stays untranslated; `labelKey` is only the
 * generic fallback for a lobby that has no mode row.
 *
 * It lives here rather than in `LfgTeamCard` because the lobby banner and the
 * join dialog need it too, and the card is a Client Component — a server page
 * shouldn't have to cross that boundary just to read three colours.
 */
export const modeStyles: Record<
  LfgTeam["mode"],
  { labelKey: keyof Dictionary["lfg"]; className: string }
> = {
  ranked: {
    labelKey: "modeRanked",
    className: "border-brand text-brand bg-[rgba(15,23,42,0.8)]",
  },
  casual: {
    labelKey: "modeCasual",
    className: "border-text-muted text-text-muted bg-bg-card-alt",
  },
  tournament: {
    labelKey: "modeTournament",
    className: "border-[#ebc15d] text-[#ebc15d] bg-[rgba(15,23,42,0.8)]",
  },
};
