"use client";

import Link from "next/link";
import Image from "next/image";
import { pendingReviews, type MatchRecord } from "@/data/match-history";
import { modeStyles } from "@/data/mode-badges";
import PlayerAvatar from "@/components/lfg/PlayerAvatar";
import { useT } from "@/i18n/client";
import { formatAgo } from "@/lib/relative-time";
import { coverPosition } from "@/data/lfg-covers";

interface MatchHistoryListProps {
  matches: MatchRecord[];
  slug: string;
  /** Only the owner can act on unrated teammates, so hide the nudge otherwise. */
  isOwner: boolean;
  /** Compact rows for the profile page; roomier ones for the full list. */
  compact?: boolean;
  /** Whose history this is: their face leads the row's avatar stack. */
  owner: { name: string; avatar: string };
}

export default function MatchHistoryList({
  matches,
  slug,
  isOwner,
  compact = false,
  owner,
}: MatchHistoryListProps) {
  const t = useT();

  if (matches.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border-default p-6 text-center text-xs text-text-muted">
        {t.profile.noCompletedMatches}
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-2.5">
      {matches.map((match) => {
        const mode = modeStyles[match.mode];
        const pending = pendingReviews(match);

        return (
          <li key={match.id}>
            <Link
              href={`/profile/${slug}/matches/${match.id}`}
              className="flex items-center gap-3 rounded-xl border border-border-default bg-bg-page p-3 transition-colors hover:border-border-strong"
            >
              {/* The lobby's cover: the quickest way to tell rows apart. */}
              <div
                className={`relative hidden shrink-0 overflow-hidden rounded-lg sm:block ${
                  compact ? "size-10" : "size-12"
                }`}
              >
                <Image
                  src={match.cover}
                  alt=""
                  fill
                  sizes="48px"
                  className="object-cover"
                  style={{ objectPosition: coverPosition(match.cover) }}
                />
              </div>

              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-sm font-bold text-white">
                    {match.lobbyName}
                  </span>
                  <span
                    className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide ${mode.className}`}
                  >
                    {t.lfg[mode.labelKey]}
                  </span>
                  {match.viewerWasLeader && (
                    <span className="shrink-0 rounded bg-brand/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-brand">
                      {t.profile.leader}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-text-muted">
                  <span>{match.lobbyType}</span>
                  <span>•</span>
                  <span>{match.duration}</span>
                  {isOwner && pending.length > 0 && (
                    <>
                      <span>•</span>
                      <span className="font-semibold text-star">
                        {pending.length} teammate
                        {pending.length === 1 ? "" : "s"} not rated
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* The teammate faces are decoration — on a phone they and the
                  fixed-width timestamp between them left about 130px for the
                  lobby name, which truncated almost every title. */}
              <div className="hidden shrink-0 items-center sm:flex">
                <PlayerAvatar
                  src={owner.avatar}
                  name={owner.name}
                  className="size-7 border-2 border-brand"
                />
                {match.teammates.slice(0, 3).map((teammate) => (
                  <PlayerAvatar
                    key={teammate.id}
                    src={teammate.avatar}
                    name={teammate.name}
                    className="-ml-2 size-7 border-2 border-bg-page"
                  />
                ))}
                {match.teammates.length > 3 && (
                  <div className="-ml-2 flex size-7 items-center justify-center rounded-full border-2 border-bg-page bg-white/10 text-[10px] font-bold text-white">
                    +{match.teammates.length - 3}
                  </div>
                )}
              </div>

              <span className="shrink-0 text-right text-[11px] text-text-muted sm:w-[76px]">
                {formatAgo(t, match.endedAt)}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
