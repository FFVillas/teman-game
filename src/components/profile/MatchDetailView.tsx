"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import RatingModal, { type LobbyReview } from "@/components/lobby/RatingModal";
import { modeStyles } from "@/data/mode-badges";
import UserAvatar from "@/components/UserAvatar";
import type { MatchRecord, MatchTeammate } from "@/data/match-history";
import type { ReportSubmission } from "@/data/lfg-lobby";
import BackLink from "@/components/BackLink";
import { useRating } from "@/lib/use-rating";
import { useT } from "@/i18n/client";
import { format } from "@/i18n/format";
import { coverPosition } from "@/data/lfg-covers";

interface MatchDetailViewProps {
  match: MatchRecord;
  slug: string;
  username: string;
  /** The history owner's picture, for their own row on the roster. */
  ownerAvatar?: string;
  /** Only the owner of the history can rate or report from here. */
  isOwner: boolean;
  /** A real match: ratings and reports are saved. Mock matches only pretend. */
  live?: boolean;
}

export default function MatchDetailView({
  match,
  slug,
  username,
  ownerAvatar = "",
  isOwner,
  live = false,
}: MatchDetailViewProps) {
  const t = useT();
  const mode = modeStyles[match.mode];
  const router = useRouter();

  // Updated in place as ratings are saved, so the roster changes without
  // waiting for the page to re-read itself.
  const [reviewed, setReviewed] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(match.teammates.map((t) => [t.id, t.reviewed]))
  );
  const [queue, setQueue] = useState<MatchTeammate[]>([]);
  const [justSaved, setJustSaved] = useState(0);
  const { tagsFor, saveReview, saveReport } = useRating(
    match.id,
    live ? match.teammates.map((teammate) => teammate.id) : [],
  );

  const ratingsOpen = match.rateable !== false;
  const pending = ratingsOpen ? match.teammates.filter((t) => !reviewed[t.id]) : [];

  function handleComplete(
    reviews: LobbyReview[],
    reports: ReportSubmission[]
  ) {
    const touched = new Set([
      ...reviews.map((r) => r.targetId),
      ...reports.map((r) => r.targetId),
    ]);
    setReviewed((prev) => {
      const next = { ...prev };
      for (const id of touched) next[id] = true;
      return next;
    });
    setJustSaved(touched.size);
    setQueue([]);
    if (live) router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <BackLink label={t.profile.backToMatchHistory} href={`/profile/${slug}/matches`} />

      <header className="relative overflow-hidden rounded-2xl border border-border-strong bg-bg-card-alt">
        {/*
          Cover art is boxed on the right rather than stretched full-bleed.
          The art is portrait; spanning it across the whole ~950px header
          upscales it several times over and reads as a blurry zoom.
        */}
        <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[42%] max-w-[400px] sm:block">
          <Image
            src={match.cover}
            alt=""
            fill
            sizes="400px"
            priority
            className="object-cover"
            style={{ objectPosition: coverPosition(match.cover) }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-bg-card-alt via-bg-card-alt/55 to-transparent" />
        </div>

        <div className="relative flex flex-col gap-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[9px] font-semibold uppercase tracking-wide ${mode.className}`}
            >
              {t.lfg[mode.labelKey]}
            </span>
            <span className="inline-flex items-center rounded-full border border-border-strong px-2.5 py-1 text-[9px] font-semibold uppercase tracking-wide text-text-muted">
              {t.profile.completed}
            </span>
            {match.viewerWasLeader && (
              <span className="rounded bg-brand/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-brand">
                {t.profile.youLedThisLobby}
              </span>
            )}
          </div>

          <h1 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
            {match.lobbyName}
          </h1>

          <dl className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px]">
            {[
              [t.profile.ended, match.endedOn],
              [t.profile.duration, match.duration],
              [t.profile.type, match.lobbyType],
              [t.profile.region, match.region],
            ].map(([label, value]) => (
              <div key={label} className="flex flex-col gap-0.5">
                <dt className="font-bold uppercase tracking-wider text-text-muted">
                  {label}
                </dt>
                <dd className="text-xs font-semibold text-white">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      {justSaved > 0 && (
        <p className="rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-xs text-success">
          Saved — {justSaved} teammate{justSaved === 1 ? "" : "s"} updated.
        </p>
      )}

      {isOwner && !ratingsOpen && (
        <p className="rounded-xl border border-border-default bg-bg-card-alt px-4 py-3 text-xs text-text-muted">
          {format(t.profile.ratingsClosedShort, {
            minutes: match.minLobbyMinutes ?? 15,
          })}
        </p>
      )}

      {isOwner && pending.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-star/30 bg-star/[0.07] px-4 py-3">
          <p className="text-xs text-text-subtle">
            You haven&apos;t rated{" "}
            <span className="font-bold text-star">
              {pending.length} teammate{pending.length === 1 ? "" : "s"}
            </span>{" "}
            from this lobby yet. You can still do it here.
          </p>
          <button
            type="button"
            onClick={() => setQueue(pending)}
            className="flex h-9 shrink-0 items-center justify-center rounded-lg bg-brand px-4 text-xs font-bold text-white transition-opacity hover:opacity-90"
          >
            Rate {pending.length === 1 ? "them" : "all"}
          </button>
        </div>
      )}

      <section className="flex flex-col gap-3 rounded-2xl border border-border-strong bg-bg-card-alt p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-bold uppercase tracking-widest text-text-muted">
            {t.profile.lobbyRoster}
          </h2>
          <span className="text-xs font-bold text-white">
            {match.teammates.length + 1} players
          </span>
        </div>

        <ul className="flex flex-col gap-2">
          {/* Whose history this is, first, so the roster shows everyone who
              played and matches the count above. */}
          <li className="flex items-center gap-3 rounded-xl border border-brand/30 bg-brand/[0.05] p-3">
            <UserAvatar
              src={ownerAvatar}
              name={username}
              className={`size-10 ${match.viewerWasLeader ? "border-2 border-brand" : ""}`}
            />
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="truncate text-sm font-bold text-white">{username}</span>
              {isOwner && (
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white/70">
                  You
                </span>
              )}
              {match.viewerWasLeader && (
                // eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization
                <img
                  src="/icons/lfg-crown.svg"
                  alt={t.profile.leader}
                  title={t.profile.leader}
                  className="size-4"
                />
              )}
            </div>
          </li>
          {match.teammates.map((teammate) => {
            const isReviewed = reviewed[teammate.id];

            return (
              <li
                key={teammate.id}
                className="flex flex-wrap items-center gap-3 rounded-xl border border-border-default bg-bg-page p-3"
              >
                <UserAvatar
                  src={teammate.avatar}
                  name={teammate.name}
                  className={`size-10 ${teammate.wasLeader ? "border-2 border-brand" : ""}`}
                />

                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {teammate.slug ? (
                      <Link
                        href={`/profile/${teammate.slug}`}
                        className="truncate text-sm font-bold text-white hover:text-brand"
                      >
                        {teammate.name}
                      </Link>
                    ) : (
                      <span className="truncate text-sm font-bold text-white">
                        {teammate.name}
                      </span>
                    )}
                    {teammate.wasLeader && (
                      // eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization
                      <img
                        src="/icons/lfg-crown.svg"
                        alt={t.profile.leader}
                        title={t.profile.leader}
                        className="size-4"
                      />
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-text-muted">
                    {teammate.rank ? (
                      <span className="flex items-center gap-1">
                        {teammate.rank.icon && (
                          // eslint-disable-next-line @next/next/no-img-element -- static badge icon, no benefit from next/image optimization
                          <img src={teammate.rank.icon} alt="" className="size-3" />
                        )}
                        <span className={`font-bold ${teammate.rank.colorClass}`}>
                          {teammate.rank.name}
                        </span>
                      </span>
                    ) : (
                      <span className="opacity-60">Unranked</span>
                    )}
                    {teammate.role && (
                      <span className="flex items-center gap-1">
                        {teammate.role.icon && (
                          // eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization
                          <img src={teammate.role.icon} alt="" className="size-3" />
                        )}
                        {teammate.role.name}
                      </span>
                    )}
                  </div>
                </div>

                {isReviewed && ratingsOpen ? (
                  <span className="shrink-0 rounded-md bg-success/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-success">
                    {t.profile.reviewed}
                  </span>
                ) : isOwner ? (
                  <div className="flex shrink-0 items-center gap-2">
                    {ratingsOpen && (
                      <button
                        type="button"
                        onClick={() => setQueue([teammate])}
                        className="flex h-8 items-center justify-center rounded-lg bg-brand px-3 text-[11px] font-bold text-white transition-opacity hover:opacity-90"
                      >
                        {t.profile.rateOne}
                      </button>
                    )}
                    {teammate.slug && (
                      <Link
                        href={`/profile/${teammate.slug}/report${live ? `?lobby=${match.id}` : ""}`}
                        className="flex h-8 items-center justify-center rounded-lg border border-border-strong px-3 text-[11px] font-semibold text-text-muted transition-colors hover:border-danger hover:text-danger"
                      >
                        {t.profile.report}
                      </Link>
                    )}
                  </div>
                ) : (
                  <span className="shrink-0 rounded-md bg-white/5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-text-muted">
                    {t.profile.notRated}
                  </span>
                )}
              </li>
            );
          })}
        </ul>

        {!isOwner && (
          <p className="text-[11px] text-text-muted">
            {format(t.profile.onlyOwnerCanRate, { username })}
          </p>
        )}
      </section>

      {queue.length > 0 && (
        <RatingModal
          teammates={queue}
          lobbyName={match.lobbyName}
          game={match.game}
          lobbyId={match.id}
          onClose={() => setQueue([])}
          onComplete={handleComplete}
          {...(live && { tagsFor, onSaveReview: saveReview, onSaveReport: saveReport })}
        />
      )}
    </div>
  );
}
