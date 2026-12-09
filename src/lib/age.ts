import { format } from "@/i18n/format";
import type { Dictionary } from "@/i18n/dictionaries/en";

/**
 * 18, not 13, since the October 2026 proposal revision: Indonesia's personal
 * data law (UU PDP No. 27/2022) requires a parent or guardian's consent to
 * process a child's data, and TemanGame has no way to collect that. The
 * database enforces the same number — see
 * `20261115000000_minimum_age_18.sql`.
 */
export const MINIMUM_AGE = 18;

/**
 * Whole years between an ISO date ("YYYY-MM-DD") and today, or null when the
 * string isn't a real calendar date. Mirrors Postgres' age() so the form and
 * the database agree on who is old enough.
 */
export function ageFromDate(iso: string, today = new Date()): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];

  const date = new Date(year, month - 1, day);
  const isRealDate =
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day;
  if (!isRealDate) return null;

  let years = today.getFullYear() - year;
  const hadBirthday =
    today.getMonth() > month - 1 ||
    (today.getMonth() === month - 1 && today.getDate() >= day);
  if (!hadBirthday) years -= 1;
  return years;
}

export interface DateParts {
  year: string;
  month: string;
  day: string;
}

export const emptyDateParts: DateParts = { year: "", month: "", day: "" };

/** "2003-04-09" → { year: "2003", month: "4", day: "9" } (month is 1–12). */
export function splitDate(iso: string): DateParts {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return emptyDateParts;
  return {
    year: String(Number(match[1])),
    month: String(Number(match[2])),
    day: String(Number(match[3])),
  };
}

/** ISO date when all three parts are set, otherwise "". */
export function joinDate({ year, month, day }: DateParts): string {
  if (!year || !month || !day) return "";
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/**
 * Returns an error message, or null when the date is acceptable (or empty).
 *
 * The dictionary is an argument because this is a plain function with no
 * component around it, and what it returns is shown to the player as-is.
 */
export function validateDateOfBirth(
  iso: string,
  t: Dictionary,
): string | null {
  if (!iso) return null;
  const age = ageFromDate(iso);
  if (age === null) return t.fields.dobInvalid;
  if (age < MINIMUM_AGE) {
    return format(t.fields.dobTooYoung, { min: MINIMUM_AGE });
  }
  if (age > 120) return t.fields.dobInvalid;
  return null;
}
