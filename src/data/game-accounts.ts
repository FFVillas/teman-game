import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/format";

/**
 * What to ask a player for each game's account, and how to check it. The
 * formats come from guides and news pages, not the publishers' own
 * documentation, so check each one in the game before tightening a rule:
 * `docs/game-reference.md` ("Accounts") has the notes and sources.
 *
 * Three possible fields, mapped to `user_game_mapping`:
 *  - `ign`  → `in_game_name`  (Riot ID, Steam name, or nickname)
 *  - `id`   → `account_id`    (Player ID, UID, Character ID; digits only)
 *  - `zone` → `zone_id`       (Mobile Legends only; digits only)
 */

export type IdentityKey = "ign" | "id" | "zone";

/** A key into `gameAccounts`, so the prose can be read in either language. */
type AccountCopyKey = keyof Dictionary["gameAccounts"];

export interface IdentityField {
  key: IdentityKey;
  /**
   * The game's own name for the field ("Riot ID", "UID"). Left out of the
   * dictionary on purpose: these read the same in every language, and the
   * game itself shows them in English — the same rule as rank and role names.
   */
  label: string;
  placeholderKey: AccountCopyKey;
  /** Digits only, so the field can show a number pad on mobile. */
  numeric?: boolean;
  /** Checked only once something is typed. */
  pattern?: RegExp;
  errorKey?: AccountCopyKey;
  /** Narrow fields (a short ID) sit beside a wider one. */
  narrow?: boolean;
}

export interface IdentityFormat {
  fields: IdentityField[];
  /** Where the player finds it in the game. */
  where: string;
  note?: string;
}

export const identityFormats: Record<string, IdentityFormat> = {
  valorant: {
    fields: [
      {
        key: "ign",
        label: "Riot ID",
        placeholderKey: "riotIdPlaceholder",
        pattern: /^[^#]{3,16}#[A-Za-z0-9]{3,5}$/,
        errorKey: "riotIdError",
      },
    ],
    where: "In the game's main menu (top left), or the Riot Client.",
    note: "One Riot ID covers Valorant and League of Legends.",
  },
  "league-of-legends": {
    fields: [
      {
        key: "ign",
        label: "Riot ID",
        placeholderKey: "riotIdPlaceholder",
        pattern: /^[^#]{3,16}#[A-Za-z0-9]{3,5}$/,
        errorKey: "riotIdError",
      },
    ],
    where: "In the League client (profile), or the Riot Client.",
    note: "Same Riot ID as Valorant.",
  },
  "counter-strike-2": {
    fields: [
      {
        key: "ign",
        label: "Steam name",
        placeholderKey: "steamNamePlaceholder",
      },
    ],
    where: "Your Steam profile. A Steam link can come later with Connections.",
    note: "CS2 has no separate in-game ID.",
  },
  "mobile-legends": {
    fields: [
      { key: "ign", label: "Nickname", placeholderKey: "inGameNamePlaceholder" },
      {
        key: "id",
        label: "Player ID",
        placeholderKey: "playerIdPlaceholder",
        numeric: true,
        narrow: true,
        pattern: /^\d{6,12}$/,
        errorKey: "digitsOnly",
      },
      {
        key: "zone",
        label: "Zone ID",
        placeholderKey: "zoneIdPlaceholder",
        numeric: true,
        narrow: true,
        pattern: /^\d{3,6}$/,
        errorKey: "digitsOnly",
      },
    ],
    where: "Profile (top-left avatar). The game shows it as 12345678 (1234): the number first, the zone in brackets.",
    note: "Both numbers are needed to find the account; people often swap them.",
  },
  "free-fire": {
    fields: [
      { key: "ign", label: "Nickname", placeholderKey: "inGameNamePlaceholder" },
      {
        key: "id",
        label: "UID",
        placeholderKey: "uidPlaceholder",
        numeric: true,
        narrow: true,
        pattern: /^\d{9,10}$/,
        errorKey: "uidError",
      },
    ],
    where: "Profile (top-left avatar), under your nickname.",
    note: "The UID never changes; the nickname can.",
  },
  "pubg-mobile": {
    fields: [
      { key: "ign", label: "Character name", placeholderKey: "inGameNamePlaceholder" },
      {
        key: "id",
        label: "Character ID",
        placeholderKey: "characterIdPlaceholder",
        numeric: true,
        narrow: true,
        pattern: /^\d{9,11}$/,
        errorKey: "digitsOnlyRange",
      },
    ],
    where: "Tap your avatar: the ID and name are both shown with a copy button.",
    note: "The ID can't be changed; the name can with a rename card.",
  },
};

export const fallbackFormat: IdentityFormat = {
  fields: [{ key: "ign", label: "In-game name", placeholderKey: "inGameNamePlaceholder" }],
  where: "In the game's profile.",
};

export const formatFor = (slug: string): IdentityFormat =>
  identityFormats[slug] ?? fallbackFormat;


/**
 * The first thing wrong with what was typed, or null. Empty fields are fine
 * (every field is optional); only something typed in the wrong shape counts.
 */
export function accountProblem(
  t: Dictionary,
  slug: string,
  values: Record<IdentityKey, string>,
): string | null {
  for (const field of formatFor(slug).fields) {
    const value = values[field.key].trim();
    if (value && field.pattern && !field.pattern.test(value)) {
      return format(t.gameAccounts.problem, {
        field: field.label,
        error: field.errorKey
          ? t.gameAccounts[field.errorKey]
          : t.gameAccounts.genericError,
      });
    }
  }
  return null;
}
