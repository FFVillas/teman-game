import type { LfgTeam } from "@/data/lfg-teams";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/format";

/** The BCP 47 tag `Intl` wants for each locale we ship. */
const intlLocales: Record<Locale, string> = {
  id: "id-ID",
  en: "en-US",
};

/** Every lobby time is on Jakarta's clock — the audience's own (BAB 1). */
const LOBBY_TIME_ZONE = "Asia/Jakarta";

function jakartaDay(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: LOBBY_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/**
 * "Today 8:00 PM", "Besok 20.00", "Sat 8:00 PM" — when a scheduled lobby
 * starts, written the way the reader's language writes it.
 *
 * This used to live in `lib/lobbies.ts` as `startLabel`, hardcoded to
 * `en-US`. It belongs here: the data layer should hand over the instant and
 * let whoever draws it decide the words. Note that even the *clock* differs —
 * Indonesian writes 20.00 where English writes 8:00 PM — so passing the
 * locale to `Intl` matters as much as the dictionary does.
 */
export function formatStartTime(
  t: Dictionary,
  locale: Locale,
  iso: string,
): string {
  const start = new Date(iso);
  const now = new Date();
  const intl = intlLocales[locale];
  const time = new Intl.DateTimeFormat(intl, {
    timeZone: LOBBY_TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
  }).format(start);

  if (jakartaDay(start) === jakartaDay(now)) {
    return format(t.lfg.startsToday, { time });
  }
  const tomorrow = new Date(now.getTime() + 86_400_000);
  if (jakartaDay(start) === jakartaDay(tomorrow)) {
    return format(t.lfg.startsTomorrow, { time });
  }
  const day = new Intl.DateTimeFormat(intl, {
    timeZone: LOBBY_TIME_ZONE,
    weekday: "short",
  }).format(start);
  return format(t.lfg.startsOnDay, { day, time });
}

/** The one-line state of a lobby, for the card and the lobby header. */
export function lobbyStatusLabel(
  t: Dictionary,
  locale: Locale,
  status: LfgTeam["status"],
): string {
  switch (status.kind) {
    case "ended":
      return t.lfg.statusEnded;
    case "closed":
      return t.lfg.statusClosed;
    case "inProgress":
      return t.lfg.statusInProgress;
    case "activeNow":
      return t.lfg.statusActiveNow;
    case "startsAt":
      return status.startsAt
        ? formatStartTime(t, locale, status.startsAt)
        : t.lfg.statusActiveNow;
  }
}
