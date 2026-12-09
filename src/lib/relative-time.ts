import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/format";

/**
 * "12m ago" / "3h ago" / "2d ago" — one wording for every timestamp the app
 * shows, so the notification list and the admin console can't drift apart.
 *
 * It takes the dictionary because the unit letters and the word order both
 * change with the language: English puts "ago" after, Indonesian says "lalu",
 * and "h" for hours would read as "hari" (days) to an Indonesian player.
 */
export function formatAgo(
  t: Dictionary,
  iso: string,
  now = Date.now(),
): string {
  const diff = now - new Date(iso).getTime();
  const future = diff < 0;
  const abs = Math.abs(diff);
  const minutes = Math.round(abs / 60_000);

  if (minutes < 1) return t.time.justNow;

  const [count, past, ahead] =
    minutes < 60
      ? ([minutes, t.time.minutesAgo, t.time.inMinutes] as const)
      : minutes < 60 * 24
        ? ([Math.round(minutes / 60), t.time.hoursAgo, t.time.inHours] as const)
        : ([
            Math.round(minutes / (60 * 24)),
            t.time.daysAgo,
            t.time.inDays,
          ] as const);

  return format(future ? ahead : past, { count });
}
