import { playDayOptions } from "@/data/profile-options";
import type { Dictionary } from "@/i18n/dictionaries/en";
import type { Locale } from "@/i18n/config";

export interface Availability {
  days: string[];
  /** "HH:MM" (24h), or "" when unset. Both or neither of start/end. */
  start: string;
  end: string;
  timezone: string;
}

/** Postgres returns `time` as "20:00:00"; the time input wants "20:00". */
export function trimSeconds(time: string | null | undefined): string {
  return time ? time.slice(0, 5) : "";
}

/**
 * The stored "HH:MM" as the reader writes it: "8:00 PM" in English, "20.00"
 * in Indonesian. The value itself never changes — only how it is read out.
 */
export function formatTime(locale: Locale, time: string): string {
  const [hours, minutes] = time.split(":").map(Number);
  if (locale === "id") {
    return `${String(hours).padStart(2, "0")}.${String(minutes).padStart(2, "0")}`;
  }
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

/** Every half hour; the value is "00:00"…"23:30" whatever the label says. */
export function timeOptions(
  locale: Locale,
): { value: string; label: string }[] {
  return Array.from({ length: 48 }, (_, index) => {
    const value = `${String(Math.floor(index / 2)).padStart(2, "0")}:${index % 2 ? "30" : "00"}`;
    return { value, label: formatTime(locale, value) };
  });
}

/** "UTC+07:00" → "UTC+7", "UTC+05:30" → "UTC+5:30". Unknown values pass through. */
function shortOffset(timezone: string): string {
  const match = /^UTC([+-])(\d{2}):(\d{2})$/.exec(timezone);
  if (!match) return timezone;
  const [, sign, hours, minutes] = match;
  return `UTC${sign}${Number(hours)}${minutes === "00" ? "" : `:${minutes}`}`;
}

function formatDays(t: Dictionary, days: string[]): string {
  const set = new Set(days);
  if (set.size === 7) return t.profile.everyDay;
  const isWeekdays =
    set.size === 5 && ["mon", "tue", "wed", "thu", "fri"].every((d) => set.has(d));
  if (isWeekdays) return t.profile.weekdays;
  if (set.size === 2 && set.has("sat") && set.has("sun")) return t.profile.weekends;
  // Keep calendar order regardless of the order they were picked in.
  return playDayOptions
    .filter((day) => set.has(day.code))
    .map((day) => t.fields[day.code])
    .join(", ");
}

/**
 * One readable line for the profile, e.g. "Weekdays · 8:00 PM – 12:00 AM WIB".
 * Empty string when nothing is set, so the caller can show "Not set".
 */
export function formatAvailability(
  t: Dictionary,
  locale: Locale,
  { days, start, end, timezone }: Availability,
): string {
  const parts: string[] = [];
  if (days.length > 0) parts.push(formatDays(t, days));
  if (start && end) {
    const zone = shortOffset(timezone);
    parts.push(
      `${formatTime(locale, start)} – ${formatTime(locale, end)}${zone ? ` ${zone}` : ""}`,
    );
  }
  return parts.join(" · ");
}
