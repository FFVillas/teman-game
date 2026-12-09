import Link from "next/link";
import Image from "next/image";
import type { MyLobby } from "@/lib/lobbies";
import { modeStyles } from "@/data/mode-badges";
import PlayerAvatar from "./PlayerAvatar";
import { getDictionary, getLocale } from "@/i18n/server";
import { format } from "@/i18n/format";
import { formatStartTime } from "@/lib/lobby-status";
import type { Dictionary } from "@/i18n/dictionaries/en";
import type { Locale } from "@/i18n/config";
import { coverPosition } from "@/data/lfg-covers";

function lobbyHref(lobby: MyLobby) {
  return `/lfg/${lobby.game}/lobby/${lobby.id}`;
}

function ScheduledRow({
  lobby,
  t,
  locale,
}: {
  lobby: MyLobby;
  t: Dictionary;
  locale: Locale;
}) {
  return (
    <Link
      href={lobbyHref(lobby)}
      className="flex items-center gap-3 rounded-lg border border-border-default bg-bg-page px-3 py-2.5 transition-colors hover:border-border-strong"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
      <img src="/icons/status-dot-scheduled.svg" alt="" className="size-1.5" />
      <span className="flex-1 truncate text-xs font-bold text-white">
        {lobby.name}
      </span>
      <span className="shrink-0 rounded bg-white/5 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-text-muted">
        {lobby.isLeader ? t.lfg.leaderBadge : t.lfg.memberBadge}
      </span>
      <span className="shrink-0 text-[11px] text-text-muted">
        {lobby.scheduledStart
          ? formatStartTime(t, locale, lobby.scheduledStart)
          : null}
      </span>
    </Link>
  );
}

/** A player can hold at most this many scheduled lobbies at once. */
const MAX_SCHEDULED = 4;

interface ActiveLobbyBannerProps {
  /** The live (recruiting or playing) lobby the player is in, if any. */
  lobby: MyLobby | null;
  scheduled?: MyLobby[];
}

/**
 * "Your lobby" at the top of the LFG pages, from the player's real lobbies
 * (`fetchMyLobbies`). Shows nothing when they are in none, so a player who
 * isn't in a lobby never sees one that isn't theirs.
 */
export default async function ActiveLobbyBanner({
  lobby,
  scheduled = [],
}: ActiveLobbyBannerProps) {
  if (!lobby && scheduled.length === 0) return null;
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);

  return (
    // Deliberately low-contrast: this sits at the top of the page, so
    // position already gives it prominence — it doesn't need colour too.
    <section className="flex flex-col gap-3 rounded-2xl border border-border-subtle bg-bg-surface/40 p-4">
      {lobby && <CurrentLobby lobby={lobby} t={t} />}

      {scheduled.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
            {t.lfg.scheduled}
          </span>
          <div className="grid gap-2 sm:grid-cols-2">
            {scheduled.slice(0, MAX_SCHEDULED).map((entry) => (
              <ScheduledRow key={entry.id} lobby={entry} t={t} locale={locale} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function CurrentLobby({ lobby, t }: { lobby: MyLobby; t: Dictionary }) {
  const mode = modeStyles[lobby.mode];
  const emptySlots = Math.max(lobby.slotsTotal - lobby.members.length, 0);

  return (
    <>
      <div className="flex items-center gap-2">
        <span className="relative flex size-2">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60" />
          <span className="relative inline-flex size-2 rounded-full bg-success" />
        </span>
        <h2 className="text-xs font-bold uppercase tracking-wider text-white">
          {t.lfg.yourLobby}
        </h2>
        <span className="text-[11px] text-text-muted">
          {t.lfg.oneLiveLobby}
        </span>
      </div>

      <Link
        href={lobbyHref(lobby)}
        className="flex flex-col overflow-hidden rounded-xl border border-border-default bg-bg-card-alt transition-colors hover:border-border-strong sm:flex-row sm:items-center"
      >
        <div className="relative h-24 w-full shrink-0 sm:h-[104px] sm:w-[150px]">
          <Image
            src={lobby.cover}
            alt=""
            fill
            sizes="150px"
            className="object-cover"
            style={{ objectPosition: coverPosition(lobby.cover) }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent from-40% to-bg-card-alt to-90%" />
          <span
            className={`absolute left-3 top-3 inline-flex w-fit items-center rounded-full border px-2.5 py-1 text-[9px] font-semibold uppercase tracking-wide ${mode.className}`}
          >
            {lobby.modeLabel ?? t.lfg[mode.labelKey]}
          </span>
        </div>

        <div className="flex flex-1 flex-wrap items-center gap-4 p-4">
          <div className="flex min-w-[180px] flex-1 flex-col gap-1.5">
            <h3 className="flex items-center gap-1.5 text-base font-bold tracking-tight text-white">
              {lobby.name}
              {lobby.isLeader && (
                // eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization
                <img
                  src="/icons/lfg-crown.svg"
                  alt={t.lfg.leadsThisLobby}
                  title={t.lfg.leadsThisLobby}
                  className="size-3.5 shrink-0"
                />
              )}
              {lobby.status === "in_progress" && (
                <span className="rounded border border-success/60 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-success">
                  {t.lfg.playing}
                </span>
              )}
            </h3>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-text-muted">
              <span className="flex items-center gap-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
                <img src="/icons/lfg-region.svg" alt="" className="size-3" />
                {lobby.region}
              </span>
              <span>
                {format(t.lfg.playersCount, {
                  filled: lobby.members.length,
                  total: lobby.slotsTotal,
                })}
              </span>
            </div>
          </div>

          <div className="flex items-center">
            {lobby.members.map((member, index) => (
              <PlayerAvatar
                key={member.id}
                src={member.avatar}
                name={member.name}
                style={{ zIndex: lobby.members.length - index }}
                className="-ml-3 size-9 border-2 border-bg-card-alt text-xs first:ml-0"
              />
            ))}
            {lobby.status !== "in_progress" &&
              Array.from({ length: emptySlots }).map((_, index) => (
                <div
                  key={index}
                  className="-ml-3 flex size-9 items-center justify-center rounded-full border-2 border-bg-card-alt bg-[#272c33]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
                  <img
                    src="/icons/lfg-avatar-more.svg"
                    alt=""
                    className="size-2.5"
                  />
                </div>
              ))}
          </div>

          <div className="flex items-center gap-3">
            {lobby.isLeader && lobby.pendingRequests > 0 && (
              <span className="rounded-md bg-brand/15 px-2.5 py-1 text-[11px] font-bold text-brand">
                {lobby.pendingRequests === 1
                  ? t.lfg.requestCountOne
                  : format(t.lfg.requestsCount, {
                      count: lobby.pendingRequests,
                    })}
              </span>
            )}
            <span className="flex h-9 items-center justify-center rounded-lg bg-brand px-4 text-xs font-bold text-white">
              {t.lfg.openLobby}
            </span>
          </div>
        </div>
      </Link>
    </>
  );
}
