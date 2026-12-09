import type { Locale } from "@/i18n/config";

/**
 * How reputation is shown (proposal 3.3.1.2). The score itself is computed in
 * the database; this only decides the wording around it.
 */

/** Rated by fewer than this many different players: "New player". */
export const NEW_PLAYER_RATERS = 5;

export function isNewPlayer(raterCount: number): boolean {
  return raterCount < NEW_PLAYER_RATERS;
}

export interface SanctionEntry {
  type: "warning" | "suspension";
  /** The rule that was broken, as the moderator recorded it. */
  reason: string;
  issuedAt: string;
  /** Null for a warning, or a suspension with no end date. */
  expiresAt: string | null;
  /** A suspension still running. Worked out on the server, at read time. */
  active: boolean;
}

const day = (iso: string, locale: Locale) =>
  new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-GB", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));

/**
 * "12 Nov 2026" for a warning; "12 Nov 2026 – 19 Nov 2026" for a suspension.
 * Takes the locale because "Nov" and "Nov" happen to match but "Okt" and
 * "Oct" do not — a month name is read, not just printed.
 */
export function sanctionDates(entry: SanctionEntry, locale: Locale): string {
  if (entry.type === "warning") return day(entry.issuedAt, locale);
  return entry.expiresAt
    ? `${day(entry.issuedAt, locale)} – ${day(entry.expiresAt, locale)}`
    : `From ${day(entry.issuedAt, locale)}, no end date`;
}
