"use client";

import type { ReactNode } from "react";
import FormDropdown from "@/components/FormDropdown";
import {
  ADULT_AGE,
  daysInMonth,
  isMinor,
  joinDate,
  MAXIMUM_AGE,
  validateDateOfBirth,
  type DateParts,
} from "@/lib/age";
import { formatTime, timeOptions } from "@/lib/availability";
import {
  languageOptions,
  MAX_LANGUAGES,
  playDayOptions,
  timezoneOptions,
} from "@/data/profile-options";
import { useLocale, useT } from "@/i18n/client";
import { format } from "@/i18n/format";
import type { Dictionary } from "@/i18n/dictionaries/en";

/**
 * The account-level "player dossier" inputs — date of birth, gender,
 * languages and usual play hours. Shared by the profile edit form and the
 * onboarding step so the two can't drift apart: same vocabulary, same
 * validation, same shape written to `profiles` / `profile_private`.
 */

export const controlClass =
  "w-full rounded-lg border border-border-strong bg-bg-page px-3 py-2.5 text-xs text-white placeholder:text-text-muted focus:outline-none focus:ring-1 focus:ring-brand";
export const labelClass =
  "text-[11px] font-bold uppercase tracking-widest text-text-muted";

/**
 * The `value` is what lands in `profiles.gender` and never changes with the
 * player's language — rows already hold these strings, and a stored answer
 * that read differently per language would be two different answers. Only
 * `labelKey` is translated.
 */
export const genderOptions: {
  value: string;
  labelKey: keyof Dictionary["fields"];
}[] = [
  { value: "Male", labelKey: "genderMale" },
  { value: "Female", labelKey: "genderFemale" },
  { value: "Prefer not to say", labelKey: "genderUnspecified" },
];

/** The label for a stored gender value; unknown values show as written. */
export function genderLabel(t: Dictionary, value: string): string {
  const option = genderOptions.find((entry) => entry.value === value);
  return option ? t.fields[option.labelKey] : value;
}

/** January…December in the reader's language, indexed from 0. */
function monthLabels(t: Dictionary): string[] {
  return [
    t.fields.month1,
    t.fields.month2,
    t.fields.month3,
    t.fields.month4,
    t.fields.month5,
    t.fields.month6,
    t.fields.month7,
    t.fields.month8,
    t.fields.month9,
    t.fields.month10,
    t.fields.month11,
    t.fields.month12,
  ];
}

/** Mon…Sun, keyed by the code stored in `profiles.play_days`. */
export function weekdayLabel(t: Dictionary, code: string): string {
  const labels: Record<string, string> = {
    mon: t.fields.mon,
    tue: t.fields.tue,
    wed: t.fields.wed,
    thu: t.fields.thu,
    fri: t.fields.fri,
    sat: t.fields.sat,
    sun: t.fields.sun,
  };
  return labels[code] ?? code;
}

export function Field({
  label,
  children,
  required = false,
}: {
  label: string;
  children: ReactNode;
  /** Adds a "Required" marker after the label. */
  required?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className={labelClass}>
        {label}
        {required && <span className="ml-1.5 text-danger">*</span>}
      </span>
      {children}
    </div>
  );
}

/**
 * Shown under the date of birth when it makes the player under 18. Sign-up is
 * not refused: UU PDP No. 27/2022 counts them as a child, whose data needs a
 * parent or guardian's consent, so they are told that before continuing.
 */
export function MinorNotice({ parts }: { parts: DateParts }) {
  const t = useT();
  const iso = joinDate(parts);
  if (!iso || validateDateOfBirth(iso, t) || !isMinor(iso)) return null;
  return (
    <div
      role="note"
      className="flex flex-col gap-1 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3"
    >
      <p className="text-xs font-bold text-warning">
        {format(t.fields.minorTitle, { age: ADULT_AGE })}
      </p>
      <p className="text-xs leading-relaxed text-text-subtle">
        {t.fields.minorBody}
      </p>
    </div>
  );
}

/** Half-hour steps. A saved time that isn't on the grid is kept as an option. */
export function TimeSelect({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
}) {
  const t = useT();
  const locale = useLocale();
  const times = timeOptions(locale);
  const isOffGrid = value !== "" && !times.some((o) => o.value === value);
  const options = isOffGrid
    ? [{ value, label: formatTime(locale, value) }, ...times]
    : times;

  return (
    <FormDropdown
      label={label}
      value={value}
      onChange={onChange}
      options={options}
      placeholder={t.fields.notSet}
    />
  );
}

/**
 * Day / month / year dropdowns, newest year first, so nobody has to click back
 * through decades in a calendar popup to reach their birth year. Every age is
 * accepted; under 18 gets `MinorNotice`. Day options
 * follow the chosen month, so "31 February" can't be picked.
 */
export function DateOfBirthField({
  parts,
  onChange,
  invalid,
}: {
  parts: DateParts;
  onChange: (parts: DateParts) => void;
  invalid?: boolean;
}) {
  const t = useT();
  const thisYear = new Date().getFullYear();
  const years = Array.from(
    { length: MAXIMUM_AGE + 1 },
    (_, index) => thisYear - index
  );

  const maxDay =
    parts.month && parts.year
      ? daysInMonth(Number(parts.year), Number(parts.month))
      : parts.month
        ? daysInMonth(2000, Number(parts.month)) // leap year until a year is chosen
        : 31;

  function update(patch: Partial<DateParts>) {
    const next = { ...parts, ...patch };
    // Changing month/year can shrink the month (31 → 30, 29 → 28): clamp.
    if (next.month) {
      const limit = next.year
        ? daysInMonth(Number(next.year), Number(next.month))
        : daysInMonth(2000, Number(next.month));
      if (next.day && Number(next.day) > limit) next.day = String(limit);
    }
    onChange(next);
  }

  const dayOptions = Array.from({ length: maxDay }, (_, index) => ({
    value: String(index + 1),
    label: String(index + 1),
  }));
  const monthOptions = monthLabels(t).map((name, index) => ({
    value: String(index + 1),
    label: name,
  }));
  const yearOptions = years.map((year) => ({
    value: String(year),
    label: String(year),
  }));

  return (
    <div className="grid grid-cols-[1fr_1.6fr_1.1fr] gap-2">
      <FormDropdown
        label={t.fields.day}
        placeholder={t.fields.day}
        value={parts.day}
        onChange={(day) => update({ day })}
        options={dayOptions}
        invalid={invalid}
      />
      <FormDropdown
        label={t.fields.month}
        placeholder={t.fields.month}
        value={parts.month}
        onChange={(month) => update({ month })}
        options={monthOptions}
        invalid={invalid}
      />
      <FormDropdown
        label={t.fields.year}
        placeholder={t.fields.year}
        value={parts.year}
        onChange={(year) => update({ year })}
        options={yearOptions}
        invalid={invalid}
      />
    </div>
  );
}

export function GenderField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const t = useT();
  return (
    <FormDropdown
      label={t.fields.gender}
      placeholder={t.fields.notSet}
      value={value}
      onChange={onChange}
      options={genderOptions.map((option) => ({
        value: option.value,
        label: t.fields[option.labelKey],
      }))}
    />
  );
}

/** Chips for what's picked, plus a dropdown that resets after each pick. */
export function LanguagesField({
  languages,
  onChange,
  max = MAX_LANGUAGES,
  size = "sm",
  addAsChip = false,
}: {
  languages: string[];
  onChange: (languages: string[]) => void;
  /** How many can be picked (a lobby takes up to 4). */
  max?: number;
  size?: "sm" | "md";
  /** Put a small "+ Add" pill after the chips instead of a full-width field. */
  addAsChip?: boolean;
}) {
  const t = useT();
  const isFull = languages.length >= max;
  const addLanguage = (language: string) => {
    if (!language || languages.includes(language) || isFull) return;
    onChange([...languages, language]);
  };
  const remaining = languageOptions
    .filter((language) => !languages.includes(language))
    .map((language) => ({ value: language, label: language }));

  if (addAsChip) {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {languages.map((language) => (
          <LanguageChip
            key={language}
            language={language}
            onRemove={() => onChange(languages.filter((item) => item !== language))}
          />
        ))}
        {!isFull && (
          <FormDropdown
            variant="add"
            label={t.fields.addLanguage}
            placeholder={
              languages.length > 0
                ? t.fields.addLanguageShort
                : t.fields.addLanguage
            }
            allowEmpty={false}
            value=""
            onChange={addLanguage}
            options={remaining}
          />
        )}
      </div>
    );
  }

  return (
    <>
      {languages.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {languages.map((language) => (
            <LanguageChip
              key={language}
              language={language}
              onRemove={() => onChange(languages.filter((item) => item !== language))}
            />
          ))}
        </div>
      )}
      <FormDropdown
        size={size}
        label={t.fields.addLanguage}
        placeholder={
          isFull
            ? format(t.fields.languagesFull, { max })
            : t.fields.addLanguageHint
        }
        allowEmpty={false}
        disabled={isFull}
        value=""
        onChange={addLanguage}
        options={remaining}
      />
    </>
  );
}

function LanguageChip({
  language,
  onRemove,
}: {
  language: string;
  onRemove: () => void;
}) {
  const t = useT();
  return (
    <span className="flex items-center gap-1.5 rounded-full bg-white/10 py-1 pl-2.5 pr-1.5 text-[11px] font-semibold text-text-subtle">
      {language}
      <button
        type="button"
        onClick={onRemove}
        aria-label={format(t.fields.removeLanguage, { language })}
        className="flex size-4 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-white/10 hover:text-white"
      >
        ×
      </button>
    </span>
  );
}

export interface Schedule {
  days: string[];
  start: string;
  end: string;
  timezone: string;
}

export function ScheduleFields({
  schedule,
  onChange,
  error,
}: {
  schedule: Schedule;
  onChange: (patch: Partial<Schedule>) => void;
  error?: string;
}) {
  const t = useT();
  return (
    <>
      <Field label={t.fields.days}>
        <div className="flex flex-wrap gap-1.5">
          {playDayOptions.map((day) => {
            const isSelected = schedule.days.includes(day.code);
            return (
              <button
                key={day.code}
                type="button"
                onClick={() =>
                  onChange({
                    days: isSelected
                      ? schedule.days.filter((d) => d !== day.code)
                      : [...schedule.days, day.code],
                  })
                }
                aria-pressed={isSelected}
                className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                  isSelected
                    ? "border-brand bg-brand/10 text-brand"
                    : "border-border-strong text-text-muted hover:border-white/30"
                }`}
              >
                {weekdayLabel(t, day.code)}
              </button>
            );
          })}
        </div>
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label={t.fields.from}>
          <TimeSelect
            label={t.fields.playStart}
            value={schedule.start}
            onChange={(start) => onChange({ start })}
          />
        </Field>
        <Field label={t.fields.until}>
          <TimeSelect
            label={t.fields.playEnd}
            value={schedule.end}
            onChange={(end) => onChange({ end })}
          />
        </Field>
      </div>

      <Field label={t.fields.timezone}>
        <FormDropdown
          label={t.fields.timezone}
          value={schedule.timezone}
          onChange={(timezone) => onChange({ timezone })}
          options={timezoneOptions.map((option) => ({
            value: option,
            label: option,
          }))}
        />
      </Field>

      {error && <p className="text-[11px] text-danger">{error}</p>}
    </>
  );
}

/**
 * The two rules both screens share: a date of birth is all three parts or
 * none (and 13+), and the database requires a start *and* an end time
 * together (`profiles_play_window_check`).
 */
export function validateDossier(
  {
    dobParts,
    schedule,
  }: {
    dobParts: DateParts;
    schedule: Pick<Schedule, "start" | "end">;
  },
  /**
   * Passed in rather than read from a hook: this is a plain function, called
   * from a submit handler, and the messages it returns go straight onto the
   * screen.
   */
  t: Dictionary,
): { dateOfBirth?: string; schedule?: string } {
  const errors: { dateOfBirth?: string; schedule?: string } = {};

  const filledParts = [dobParts.day, dobParts.month, dobParts.year].filter(
    Boolean
  ).length;
  const dateError =
    filledParts > 0 && filledParts < 3
      ? t.fields.dobPartial
      : validateDateOfBirth(joinDate(dobParts), t);
  if (dateError) errors.dateOfBirth = dateError;

  if (Boolean(schedule.start) !== Boolean(schedule.end)) {
    errors.schedule = t.fields.scheduleBothTimes;
  }

  return errors;
}
