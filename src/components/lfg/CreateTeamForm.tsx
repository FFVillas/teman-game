"use client";

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { roleIconFor } from "@/data/role-icons";
import { useNotifications } from "@/contexts/NotificationContext";
import { regionsFor } from "@/data/game-regions";
import { randomCoverKey } from "@/data/lfg-covers";
import { useAuth } from "@/contexts/AuthContext";
import { createClient } from "@/lib/supabase/client";
import { createLobby, updateLobby, lobbyErrorText } from "@/lib/lobbies";
import { fetchTagCatalog } from "@/lib/tags";
import type { GameInfo } from "@/lib/games";
import {
  OPEN_BOUNDS,
  boundsFromTierRange,
  ordinalFits,
  rankRangeEnds,
  tiersOf,
  type TierRange,
} from "@/lib/ranks";
import BackLink from "@/components/BackLink";
import { LanguagesField } from "@/components/profile/DossierFields";
import RankRangeFields from "./RankRangeFields";
import { useT, useLocale } from "@/i18n/client";
import { format } from "@/i18n/format";
import type { Dictionary } from "@/i18n/dictionaries/en";
import type { Locale } from "@/i18n/config";

/**
 * Written to `lobbies.tags`, so `value` is the stored string and never
 * changes with the reader's language — only `labelKey` does.
 */
const vibeTagOptions: {
  value: string;
  labelKey: keyof Dictionary["createLobby"];
}[] = [
  { value: "Competitive", labelKey: "vibeCompetitive" },
  { value: "Chill", labelKey: "vibeChill" },
  { value: "Tactical", labelKey: "vibeTactical" },
  { value: "Grinding", labelKey: "vibeGrinding" },
  { value: "Voice Comms", labelKey: "vibeVoiceComms" },
];

/**
 * A day ("2026-10-13", a calendar date in UTC+7) plus a clock time like
 * "08:00 PM" as one moment. The form says times are local UTC+7, so the day
 * and the time are read on that clock, whatever the browser's zone is.
 */
function jakartaMoment(day: string, label: string): Date {
  const [year, month, date] = day.split("-").map(Number);
  const [clock, period] = label.split(" ");
  const [hourText, minuteText] = clock.split(":");
  let hour = Number(hourText) % 12;
  if (period === "PM") hour += 12;
  return new Date(Date.UTC(year, month - 1, date, hour - 7, Number(minuteText)));
}

/** A moment's calendar date on the UTC+7 clock, as "YYYY-MM-DD". */
function jakartaDate(moment: Date | string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date(moment));
}

/** "Today", "Tomorrow", then "Thu 15" / "Kam 15": the label on a day chip. */
function dayLabel(
  t: Dictionary,
  locale: Locale,
  day: string,
  index: number,
): string {
  if (index === 0) return t.createLobby.today;
  if (index === 1) return t.createLobby.tomorrow;
  const [year, month, date] = day.split("-").map(Number);
  const weekday = new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", {
    weekday: "short",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, date)));
  return `${weekday} ${date}`;
}

/**
 * The clock as the reader writes it. The option's *value* stays the 12-hour
 * "08:00 PM" string that `parseTime` and `clockLabel` speak, so an Indonesian
 * player picking "20.00" still stores and re-reads the same moment.
 */
function timeOptionLabel(locale: Locale, value: string): string {
  if (locale !== "id") return value;
  const [clock, period] = value.split(" ");
  const [hourText, minuteText] = clock.split(":");
  const hour = (Number(hourText) % 12) + (period === "PM" ? 12 : 0);
  return `${String(hour).padStart(2, "0")}.${minuteText}`;
}

const timeOptions = (() => {
  const times: string[] = [];
  for (let hour = 0; hour < 24; hour++) {
    for (const minute of [0, 30]) {
      const period = hour < 12 ? "AM" : "PM";
      const displayHour = hour % 12 === 0 ? 12 : hour % 12;
      times.push(
        `${String(displayHour).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${period}`
      );
    }
  }
  return times;
})();

const inputClass =
  "w-full rounded-lg border border-border-strong bg-bg-page px-4 py-3 text-sm text-white placeholder:text-text-muted focus:outline-none focus:ring-1 focus:ring-brand";

/** Greys out and disables a part of the form (a fieldset disables every control inside). */
function Lockable({ locked, children }: { locked: boolean; children: ReactNode }) {
  return (
    <fieldset
      disabled={locked}
      className={`m-0 min-w-0 border-0 p-0 ${locked ? "opacity-50" : ""}`}
    >
      {children}
    </fieldset>
  );
}

/** A stored timestamp as the form's clock label, e.g. "08:00 PM", in UTC+7. */
function clockLabel(iso: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    hour: "numeric",
    minute: "numeric",
    hour12: true,
  }).formatToParts(new Date(iso));
  const hour = parts.find((part) => part.type === "hour")?.value ?? "8";
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? "0");
  const period = (parts.find((part) => part.type === "dayPeriod")?.value ?? "PM").toUpperCase();
  return `${hour.padStart(2, "0")}:${minute >= 15 && minute < 45 ? "30" : "00"} ${period}`;
}

/** What the form starts from when it edits an existing lobby. */
export interface EditLobbyInit {
  lobbyId: string;
  status: "open" | "scheduled" | "in_progress";
  name: string;
  description: string;
  modeId: number;
  /** A region code ("AP"). */
  region: string;
  languages: string[];
  mic: boolean;
  tags: string[];
  capacity: number;
  rankRange?: TierRange;
  roleNames: string[];
  discordUrl: string;
  startsAt: string | null;
  endsAt: string | null;
  /** Pb in Persamaan 3.2 — the lobby's, not the leader's. */
  playstyle: number | null;
  /** Set B in Persamaan 3.14, at most three tag ids. */
  wantedTagIds: number[];
}

function FormField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-bold uppercase tracking-wider text-text-muted">
        {label}
      </span>
      {children}
    </div>
  );
}

function SelectField({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`${inputClass} appearance-none pr-9`}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
      <img
        src="/icons/lfg-select-chevron.svg"
        alt=""
        className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 opacity-50"
      />
    </div>
  );
}

// A lobby is a group: the leader plus at least one more (the database
// refuses capacity below 2 as well).
const MIN_GROUP_SIZE = 2;

export default function CreateTeamForm({
  gameSlug,
  gameName,
  game,
  leaderRank,
  leaderPlaystyle,
  edit,
}: {
  /** `games.slug`; picks the game's modes, regions and where Save returns to. */
  gameSlug: string;
  gameName: string;
  /** The game's ranks and roles from the database. Missing if it couldn't load. */
  game?: GameInfo;
  /** The signed-in leader's own rank in this game, e.g. "Gold 2"; "" if unknown. */
  leaderRank?: string;
  /** The leader's profile playstyle (1–5), the lobby's starting value. */
  leaderPlaystyle?: number | null;
  /** Set to edit an existing lobby instead of creating one. */
  edit?: EditLobbyInit;
}) {
  const t = useT();
  const locale = useLocale();
  const router = useRouter();
  const { toast } = useNotifications();
  const { user } = useAuth();
  const lobbiesHref = `/lfg/${gameSlug}`;
  // Editing: the mode never changes, and once the lobby is playing the group
  // size, rank range, roles and schedule are locked too.
  const lockMode = Boolean(edit);
  const lockRest = edit?.status === "in_progress";
  const leaveHref = edit ? `${lobbiesHref}/lobby/${edit.lobbyId}` : lobbiesHref;
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const modes = game?.modes ?? [];
  const modeLabels = modes.map((mode) => mode.label);
  const roles = game?.roles ?? [];
  // SelectField takes plain strings, so region labels are used as the values
  // here. The form doesn't submit anywhere yet, which is fine until lobbies
  // are real; then the stored value is the region's `value` (e.g. "AP").
  const regionList = regionsFor(gameSlug);
  const regionOptions = regionList.options.map((option) => option.label);
  const defaultRegionLabel =
    regionList.options.find((option) => option.value === regionList.default)
      ?.label ?? regionOptions[0];

  const [teamName, setTeamName] = useState(edit?.name ?? "");
  const [modeLabel, setModeLabel] = useState(
    modes.find((mode) => mode.id === edit?.modeId)?.label ?? modeLabels[0] ?? ""
  );
  // The ranks this lobby accepts. Off by default: a full group often doesn't
  // care about rank, and it's the leader's call whether to set a limit.
  const [anyRank, setAnyRank] = useState(
    edit ? !(edit.rankRange?.from || edit.rankRange?.to) : true
  );
  const [rankRange, setRankRange] = useState<TierRange>(
    edit?.rankRange ?? { from: "", to: "" }
  );
  const [description, setDescription] = useState(edit?.description ?? "");
  const [vibeTags, setVibeTags] = useState<string[]>(edit?.tags ?? ["Competitive"]);
  // Starts from the leader's own playstyle (proposal 3.3.1.2), which they can
  // change: a competitive player may still run a relaxed lobby. Never a made-up
  // default: with no profile playstyle it stays unset.
  const [playstyle, setPlaystyle] = useState<number | null>(
    edit ? edit.playstyle ?? leaderPlaystyle ?? null : leaderPlaystyle ?? null,
  );
  const [wantedTagIds, setWantedTagIds] = useState<number[]>(edit?.wantedTagIds ?? []);
  const [tagCatalog, setTagCatalog] = useState<{ id: number; name: string }[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetchTagCatalog(createClient()).then((rows) => {
      if (!cancelled) setTagCatalog(rows);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  function toggleWantedTag(id: number) {
    setWantedTagIds((prev) =>
      prev.includes(id)
        ? prev.filter((value) => value !== id)
        : // Three is the cap: |B| is the denominator in Persamaan 3.14, so a
          // longer list only makes it harder for anyone to score well.
          prev.length >= 3
          ? prev
          : [...prev, id],
    );
  }
  const [discordUrl, setDiscordUrl] = useState(edit?.discordUrl ?? "");

  const [region, setRegion] = useState<string>(
    regionList.options.find((option) => option.value === edit?.region)?.label ??
      defaultRegionLabel
  );
  // The mode decides how big a group can be (Wingman is 2, a squad is 4…).
  const maxGroupSize =
    modes.find((mode) => mode.label === modeLabel)?.maxParty ?? 5;
  const [requestedGroupSize, setGroupSize] = useState(edit?.capacity ?? 3);
  const groupSize = Math.max(MIN_GROUP_SIZE, Math.min(requestedGroupSize, maxGroupSize));

  // Who could join, from two sources: the game's own rule about how far apart
  // ranks in a party may be (applied to the people already in: just the
  // leader for now), and the range the leader chose, if any. See lib/ranks.ts.
  const tiers = useMemo(() => tiersOf(game?.ranks ?? []), [game]);
  const activeMode = modes.find((mode) => mode.label === modeLabel);
  const leaderOrdinal =
    game?.ranks.find((rank) => rank.name === leaderRank)?.ordinal ?? null;
  const chosenBounds = anyRank
    ? OPEN_BOUNDS
    : boundsFromTierRange(tiers, rankRange);
  const leaderOutsideRange =
    leaderOrdinal !== null && !ordinalFits(leaderOrdinal, chosenBounds);
  // Up to four, from the same list as profiles (the database allows four).
  const [languages, setLanguages] = useState<string[]>(
    edit ? edit.languages : ["English"]
  );
  const [playtimeMode, setPlaytimeMode] = useState<"now" | "schedule">(
    edit?.startsAt ? "schedule" : "now"
  );
  // The next seven days (today first), as UTC+7 calendar dates. A lobby being
  // edited whose day is outside that window keeps its own day as an option.
  const [dayChoices] = useState(() => {
    const todayMoment = Date.now();
    const days = Array.from({ length: 7 }, (_, offset) =>
      jakartaDate(new Date(todayMoment + offset * 86_400_000))
    );
    const stored = edit?.startsAt ? jakartaDate(edit.startsAt) : null;
    return stored && !days.includes(stored) ? [stored, ...days] : days;
  });
  const [scheduleDay, setScheduleDay] = useState(
    edit?.startsAt ? jakartaDate(edit.startsAt) : dayChoices[0]
  );
  const [scheduleStart, setScheduleStart] = useState(
    edit?.startsAt ? clockLabel(edit.startsAt) : "08:00 PM"
  );
  const [scheduleEnd, setScheduleEnd] = useState(
    edit?.endsAt ? clockLabel(edit.endsAt) : "11:00 PM"
  );
  const [seekingRoles, setSeekingRoles] = useState<string[]>(edit?.roleNames ?? []);
  const [anyRole, setAnyRole] = useState(edit ? edit.roleNames.length === 0 : false);
  const [micRequired, setMicRequired] = useState(edit?.mic ?? true);

  function toggleVibeTag(tag: string) {
    setVibeTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  function toggleSeekingRole(role: string) {
    setSeekingRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    if (!user) {
      setSubmitError(t.createLobby.logInFirst);
      return;
    }
    if (!game || !activeMode) {
      setSubmitError(t.createLobby.pickModeFirst);
      return;
    }

    // The form holds labels; the database stores codes and ids.
    const regionCode =
      regionList.options.find((option) => option.label === region)?.value ??
      regionList.default;
    const ends = anyRank ? {} : rankRangeEnds(game.ranks, rankRange);
    const now = new Date();
    const startsAt =
      playtimeMode === "schedule" ? jakartaMoment(scheduleDay, scheduleStart) : null;
    // An end that isn't after the start is the next day (11 PM to 1 AM).
    let endsAt: Date | null = null;
    if (startsAt && scheduleEnd) {
      endsAt = jakartaMoment(scheduleDay, scheduleEnd);
      while (endsAt.getTime() <= startsAt.getTime()) {
        endsAt = new Date(endsAt.getTime() + 86_400_000);
      }
    }
    // The database allows a few minutes of slack; beyond that the time has gone.
    if (
      startsAt &&
      startsAt.getTime() < now.getTime() - 5 * 60_000 &&
      !(edit?.startsAt && jakartaDate(edit.startsAt) === scheduleDay && scheduleStart === clockLabel(edit.startsAt))
    ) {
      setSubmitError(t.createLobby.startTimePassed);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    if (edit) {
      // Leaving a schedule untouched keeps its stored moments, so saving a
      // lobby whose start has just passed doesn't push it to tomorrow.
      const keepStart =
        edit.startsAt &&
        playtimeMode === "schedule" &&
        scheduleDay === jakartaDate(edit.startsAt) &&
        scheduleStart === clockLabel(edit.startsAt);
      const keepEnd =
        edit.endsAt && keepStart && scheduleEnd === clockLabel(edit.endsAt);
      const failure = await updateLobby(createClient(), {
        lobbyId: edit.lobbyId,
        name: teamName.trim(),
        description,
        region: regionCode,
        languages,
        micRequired,
        tags: vibeTags,
        playstyle,
        wantedTagIds,
        capacity: groupSize,
        startsAt: keepStart ? edit.startsAt : (startsAt?.toISOString() ?? null),
        endsAt: keepEnd ? edit.endsAt : (endsAt?.toISOString() ?? null),
        minRankId: ends.from?.id ?? null,
        maxRankId: ends.to?.id ?? null,
        roleIds: anyRole
          ? []
          : game.roles
              .filter((role) => seekingRoles.includes(role.name))
              .map((role) => role.id),
        discordUrl,
      });
      setSubmitting(false);
      if (failure) {
        setSubmitError(lobbyErrorText(t, failure));
        return;
      }
      toast({
        tone: "success",
        title: t.createLobby.lobbyUpdated,
        body: t.createLobby.changesSaved,
      });
      router.push(leaveHref);
      router.refresh();
      return;
    }

    const result = await createLobby(createClient(), {
      game,
      modeId: activeMode.id,
      name: teamName.trim(),
      description,
      region: regionCode,
      languages,
      micRequired,
      tags: vibeTags,
      playstyle,
      wantedTagIds,
      capacity: groupSize,
      startsAt: startsAt?.toISOString() ?? null,
      endsAt: endsAt?.toISOString() ?? null,
      minRankId: ends.from?.id ?? null,
      maxRankId: ends.to?.id ?? null,
      cover: randomCoverKey(gameSlug),
      roleIds: anyRole
        ? []
        : game.roles
            .filter((role) => seekingRoles.includes(role.name))
            .map((role) => role.id),
      discordUrl,
    });
    setSubmitting(false);

    if ("error" in result) {
      setSubmitError(lobbyErrorText(t, result.error));
      return;
    }
    // No pop-up: the lobby list opens with it at the top as "Your lobby".
    router.push(lobbiesHref);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <BackLink
        label={
          edit ? t.createLobby.backToLobby : t.createLobby.backToLobbies
        }
        href={leaveHref}
      />

      <div className="overflow-hidden rounded-2xl border border-border-strong bg-bg-card-alt">
        <div className="flex flex-col gap-2 px-6 pb-6 pt-8 sm:px-10 sm:pt-10">
          <h1 className="text-2xl font-bold text-white sm:text-3xl">
            {edit ? t.createLobby.editTitle : t.createLobby.createTitle}
          </h1>
          <p className="text-sm text-text-muted">
            {edit
              ? lockRest
                ? t.createLobby.lockedHint
                : t.createLobby.modeLockedHint
              : `Set up a lobby for your next ${gameName} match and choose who joins.`}
          </p>
        </div>

        <div className="flex flex-col gap-8 px-6 pb-8 sm:px-10 lg:flex-row">
          <div className="flex flex-1 flex-col gap-6">
            <FormField label={t.createLobby.lobbyName}>
              <input
                value={teamName}
                onChange={(event) => setTeamName(event.target.value)}
                placeholder="e.g. Midnight Squad"
                className={inputClass}
              />
            </FormField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Lockable locked={lockMode}>
                <FormField label={t.createLobby.gameMode}>
                  <SelectField
                    value={modeLabel}
                    onChange={setModeLabel}
                    options={modeLabels}
                  />
                </FormField>
              </Lockable>
              {tiers.length > 0 && (
                <Lockable locked={lockRest}>
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-text-muted">
                      {t.createLobby.rankRequirement}
                    </span>
                    <AnyToggle
                      label={t.createLobby.anyRank}
                      on={anyRank}
                      onChange={setAnyRank}
                    />
                  </div>

                  {anyRank ? (
                    <p className="rounded-lg border border-dashed border-border-strong px-4 py-3 text-sm text-text-muted">
                      {t.createLobby.anyoneCanJoin}
                    </p>
                  ) : (
                    <RankRangeFields
                      size="md"
                      labelPrefix={t.createLobby.acceptedRank}
                      tiers={tiers}
                      value={rankRange}
                      onChange={setRankRange}
                    />
                  )}

                  {leaderOutsideRange && (
                    <p className="text-xs text-danger">
                      {format(t.createLobby.ownRankOutside, {
                        rank: leaderRank ?? "",
                      })}
                    </p>
                  )}
                </div>
                </Lockable>
              )}
            </div>

            <FormField label={t.createLobby.description}>
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder={t.createLobby.descriptionPlaceholder}
                rows={5}
                className={`${inputClass} h-[140px] resize-none`}
              />
            </FormField>

            <FormField label={t.createLobby.voiceLink}>
              <input
                type="url"
                value={discordUrl}
                onChange={(event) => setDiscordUrl(event.target.value)}
                placeholder="https://discord.gg/yourcode"
                className={inputClass}
              />
            </FormField>

            {/*
              Two inputs the recommendation formula reads from the lobby
              itself: Pb (Persamaan 3.2) and set B (Persamaan 3.14). Separate
              from Vibe Tags below, which describe the lobby to readers and
              have their own vocabulary — they are not scored.
            */}
            <div className="flex flex-col gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-text-muted">
                {t.createLobby.howThisLobbyPlays}
              </span>
              <div className="flex flex-wrap gap-2">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={playstyle === value}
                    onClick={() => setPlaystyle(value)}
                    className={`flex h-9 w-12 items-center justify-center rounded-lg border text-xs font-bold transition-colors ${
                      playstyle === value
                        ? "border-brand bg-brand/10 text-white"
                        : "border-border-strong text-text-muted hover:border-white/30"
                    }`}
                  >
                    {value}
                  </button>
                ))}
              </div>
              <div className="flex justify-between text-[11px] text-text-muted">
                <span>{t.createLobby.veryCasual}</span>
                <span>{t.createLobby.veryCompetitive}</span>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-text-muted">
                  {t.createLobby.teammatesWanted}
                </span>
                <span className="text-xs font-bold text-text-muted">
                  {wantedTagIds.length}/3
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {tagCatalog.map((tag) => {
                  const picked = wantedTagIds.includes(tag.id);
                  const full = wantedTagIds.length >= 3 && !picked;
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      aria-pressed={picked}
                      disabled={full}
                      onClick={() => toggleWantedTag(tag.id)}
                      className={`rounded-full border px-4 py-1.5 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                        picked
                          ? "border-brand text-brand"
                          : "border-border-strong text-text-muted hover:border-white/30"
                      }`}
                    >
                      {tag.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-text-muted">
                {t.createLobby.vibeTags}
              </span>
              <div className="flex flex-wrap gap-2">
                {vibeTagOptions.map((tag) => {
                  const isSelected = vibeTags.includes(tag.value);
                  return (
                    <button
                      key={tag.value}
                      type="button"
                      onClick={() => toggleVibeTag(tag.value)}
                      aria-pressed={isSelected}
                      className={`rounded-full border px-4 py-1.5 text-xs transition-colors ${
                        isSelected
                          ? "border-brand text-brand"
                          : "border-border-strong text-text-muted hover:border-white/30"
                      }`}
                    >
                      {t.createLobby[tag.labelKey]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <aside className="w-full shrink-0 lg:w-[320px]">
            <div className="flex flex-col gap-6 rounded-[24px] border border-border-strong bg-bg-card-alt p-6">
              <div className="flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
                <img
                  src="/icons/lfg-settings-sliders.svg"
                  alt=""
                  className="size-[18px] opacity-70"
                />
                <h2 className="text-base font-bold text-white">
                  {t.createLobby.lobbySettings}
                </h2>
              </div>

              <FormField label={t.createLobby.region}>
                <SelectField
                  value={region}
                  onChange={setRegion}
                  options={regionOptions}
                />
              </FormField>

              <Lockable locked={lockRest}>
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-text-muted">
                    {t.createLobby.groupSize}
                  </span>
                  <span className="text-xs font-bold text-white">
                    {format(t.createLobby.spots, {
                      used: groupSize,
                      max: maxGroupSize,
                    })}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border-strong bg-bg-page py-1.5 pl-4 pr-1.5">
                  <div className="flex items-center gap-1.5">
                    {Array.from({ length: maxGroupSize }).map((_, index) => (
                      <span
                        key={index}
                        className={`size-2 rounded-full ${
                          index < groupSize ? "bg-brand" : "bg-white/15"
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={t.createLobby.decreaseGroupSize}
                      onClick={() =>
                        setGroupSize(Math.max(MIN_GROUP_SIZE, groupSize - 1))
                      }
                      disabled={groupSize <= MIN_GROUP_SIZE}
                      className="flex size-7 items-center justify-center rounded border border-border-strong bg-white/[0.06] transition-colors hover:bg-white/10 disabled:opacity-35 disabled:hover:bg-white/[0.06]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
                      <img
                        src="/icons/lfg-minus.svg"
                        alt=""
                        className="size-3.5"
                      />
                    </button>
                    <button
                      type="button"
                      aria-label={t.createLobby.increaseGroupSize}
                      onClick={() =>
                        setGroupSize(Math.min(maxGroupSize, groupSize + 1))
                      }
                      disabled={groupSize >= maxGroupSize}
                      className="flex size-7 items-center justify-center rounded border border-border-strong bg-white/[0.06] transition-colors hover:bg-white/10 disabled:opacity-35 disabled:hover:bg-white/[0.06]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
                      <img
                        src="/icons/lfg-plus.svg"
                        alt=""
                        className="size-3.5"
                      />
                    </button>
                  </div>
                </div>
              </div>
              </Lockable>

              <FormField label={t.createLobby.languages}>
                <LanguagesField
                  languages={languages}
                  onChange={setLanguages}
                  max={4}
                  size="md"
                  addAsChip
                />
              </FormField>

              <Lockable locked={lockRest}>
              <div className="flex flex-col gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-text-muted">
                  {t.createLobby.playtime}
                </span>
                <div className="flex gap-1 rounded-lg border border-border-strong bg-bg-page p-1">
                  <button
                    type="button"
                    onClick={() => setPlaytimeMode("now")}
                    aria-pressed={playtimeMode === "now"}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition-colors ${
                      playtimeMode === "now"
                        ? "bg-white/10 text-white"
                        : "text-text-muted"
                    }`}
                  >
                    {playtimeMode === "now" && (
                      <span className="size-1.5 rounded-full bg-[#10b981]" />
                    )}
                    {t.createLobby.lookingNow}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlaytimeMode("schedule")}
                    aria-pressed={playtimeMode === "schedule"}
                    className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition-colors ${
                      playtimeMode === "schedule"
                        ? "bg-white/10 text-white"
                        : "text-text-muted"
                    }`}
                  >
                    {t.createLobby.schedule}
                  </button>
                </div>

                {playtimeMode === "schedule" && (
                  <>
                    <div className="flex flex-wrap gap-1.5">
                      {dayChoices.map((day, index) => {
                        const isSelected = day === scheduleDay;
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => setScheduleDay(day)}
                            aria-pressed={isSelected}
                            className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                              isSelected
                                ? "border-brand bg-brand/10 text-brand"
                                : "border-border-strong text-text-muted hover:border-white/30"
                            }`}
                          >
                            {dayLabel(t, locale, day, index)}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <select
                          value={scheduleStart}
                          onChange={(event) =>
                            setScheduleStart(event.target.value)
                          }
                          className="w-full appearance-none rounded-lg border border-border-default bg-bg-page py-2 pl-3 pr-8 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand"
                        >
                          {timeOptions.map((time) => (
                            <option key={time} value={time}>
                              {timeOptionLabel(locale, time)}
                            </option>
                          ))}
                        </select>
                        {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
                        <img
                          src="/icons/lfg-select-chevron.svg"
                          alt=""
                          className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2"
                        />
                      </div>
                      <span className="text-xs text-white">
                        {t.createLobby.to}
                      </span>
                      <div className="relative flex-1">
                        <select
                          value={scheduleEnd}
                          onChange={(event) =>
                            setScheduleEnd(event.target.value)
                          }
                          className="w-full appearance-none rounded-lg border border-border-default bg-bg-page py-2 pl-3 pr-8 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand"
                        >
                          {timeOptions.map((time) => (
                            <option key={time} value={time}>
                              {timeOptionLabel(locale, time)}
                            </option>
                          ))}
                        </select>
                        {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
                        <img
                          src="/icons/lfg-select-chevron.svg"
                          alt=""
                          className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2"
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 px-1">
                      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
                      <img
                        src="/icons/lfg-utc-globe.svg"
                        alt=""
                        className="size-2.5"
                      />
                      <span className="text-[11px] text-text-muted">
                        {t.createLobby.timeZoneNote}
                      </span>
                    </div>
                  </>
                )}
              </div>
              </Lockable>

              {roles.length > 0 && (
                <Lockable locked={lockRest}>
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-text-muted">
                      {t.createLobby.seekingRoles}
                    </span>
                    <AnyToggle
                      label={t.createLobby.anyRole}
                      on={anyRole}
                      onChange={setAnyRole}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {roles.map((role) => {
                      const isSelected = seekingRoles.includes(role.name);
                      const icon = roleIconFor(gameSlug, role.name);
                      return (
                        <button
                          key={role.id}
                          type="button"
                          title={role.name}
                          aria-pressed={isSelected}
                          disabled={anyRole}
                          onClick={() => toggleSeekingRole(role.name)}
                          className={`flex items-center justify-center rounded-lg border transition-colors disabled:opacity-40 ${
                            icon ? "size-10" : "px-3 py-2 text-xs font-semibold"
                          } ${
                            isSelected && !anyRole
                              ? "border-white/20 bg-white/10 text-white"
                              : "border-border-strong bg-bg-page text-text-muted"
                          }`}
                        >
                          {icon ? (
                            // eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization
                            <img src={icon} alt={role.name} className="size-4" />
                          ) : (
                            role.name
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
                </Lockable>
              )}

              <div className="flex items-center justify-between border-t border-border-strong pt-6">
                <div className="flex items-center gap-3">
                  <div className="flex size-8 items-center justify-center rounded-lg bg-white/10">
                    {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
                    <img
                      src="/icons/lfg-mic-outline.svg"
                      alt=""
                      className="h-4 w-3"
                    />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-white">
                      {t.createLobby.micRequired}
                    </span>
                    <span className="text-xs text-text-muted">
                      {t.createLobby.micRequiredHint}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={micRequired}
                  aria-label={t.createLobby.toggleMicRequired}
                  onClick={() => setMicRequired((value) => !value)}
                  className={`flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                    micRequired
                      ? "justify-end bg-[#10b981]"
                      : "justify-start bg-white/15"
                  }`}
                >
                  <span className="size-4 rounded-full bg-white shadow" />
                </button>
              </div>
            </div>
          </aside>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t-2 border-border-strong px-6 py-5 sm:px-10">
          <p
            role={submitError ? "alert" : undefined}
            className={`text-sm ${submitError ? "text-danger" : "text-text-muted"}`}
          >
            {submitError ?? ""}
          </p>
          <div className="flex items-center gap-6">
            <Link
              href={leaveHref}
              className="text-sm font-bold text-text-muted transition-colors hover:text-white"
            >
              {t.createLobby.discard}
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-brand px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? edit
                  ? t.createLobby.saving
                  : t.createLobby.creating
                : edit
                  ? t.createLobby.saveChanges
                  : t.createLobby.createLobby}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

/**
 * "Any rank" / "Any role": a small pill beside the section heading that
 * lights up when on, instead of a bare browser checkbox.
 */
function AnyToggle({
  label,
  on,
  onChange,
}: {
  label: string;
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => onChange(!on)}
      className={`flex items-center gap-1 rounded-full border py-0.5 pl-1.5 pr-2.5 text-[11px] font-semibold transition-colors ${
        on
          ? "border-brand bg-brand/15 text-white"
          : "border-white/15 text-text-muted hover:border-white/30 hover:text-white"
      }`}
    >
      <span
        className={`flex size-3.5 items-center justify-center rounded-full ${
          on ? "bg-brand" : "border border-white/25"
        }`}
      >
        {on && (
          <svg viewBox="0 0 16 16" aria-hidden="true" className="size-2.5 text-white">
            <path
              d="M3.5 8.5l3 3L12.5 5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </span>
      {label}
    </button>
  );
}
