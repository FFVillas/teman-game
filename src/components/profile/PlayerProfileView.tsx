"use client";

import RatingBadge from "@/components/RatingBadge";
import { useState } from "react";
import Link from "next/link";
import type { PlayerProfile } from "@/data/player-profiles";
import type { MatchRecord } from "@/data/match-history";
import MatchHistoryList from "./MatchHistoryList";
import ProfileFriendButton from "./ProfileFriendButton";
import BackLink from "@/components/BackLink";
import { EmptyState, NotSet, NotSetOrAdd } from "@/components/EmptyState";
import { connectProviders } from "@/data/connect-providers";
import { rankIconFor } from "@/data/rank-icons";
import GameSummaryCard, { type GameSummary } from "./GameSummaryCard";
import { profileCompleteness } from "@/lib/profile-completeness";
import { gameByName } from "@/data/games";
import { NEW_PLAYER_RATERS, isNewPlayer, sanctionDates } from "@/lib/reputation";
import { useLocale, useT } from "@/i18n/client";
import { format } from "@/i18n/format";
import { formatAvailability } from "@/lib/availability";
import { formatAgo } from "@/lib/relative-time";
import { genderLabel } from "./DossierFields";
import { playstyleLabelKeys } from "@/data/profile-options";

/**
 * Type scale here deliberately matches the lobby and LFG screens — section
 * headings at 11px uppercase, cards at p-5, header actions at h-10/text-xs.
 * Profile used to run ~1.4x larger than the rest of the app and read as a
 * different product.
 */
const sectionHeading =
  "text-[11px] font-bold uppercase tracking-widest text-text-muted";
const fieldLabel =
  "text-[10px] font-bold uppercase tracking-wide text-text-muted";

/** The profile alone keeps a row of five stars, the empty ones dimmed. */
function StarRow({ score }: { score: number }) {
  const fullStars = Math.floor(score);
  const hasHalfStar = score - fullStars >= 0.5;

  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, index) => {
        const isFull = index < fullStars;
        const isHalf = !isFull && index === fullStars && hasHalfStar;
        return (
          // eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization
          <img
            key={index}
            src={isHalf ? "/icons/player-star-half.svg" : "/icons/player-star-full.svg"}
            alt=""
            className={`h-3 w-3.5 ${isFull || isHalf ? "" : "opacity-20"}`}
          />
        );
      })}
    </div>
  );
}


/**
 * Real profiles carry `gameSetups` (what the player saved per game). Mock
 * profiles predate `user_game_mapping` and carry `gameStats` instead
 * (with invented win rates). Reading them through the same shape keeps one
 * rendering path until the social/LFG mock rows read from the database too.
 */
function gamesOf(profile: PlayerProfile): GameSummary[] {
  if (profile.gameSetups) {
    return profile.gameSetups.map((setup) => ({
      slug: setup.gameSlug,
      name: setup.gameName,
      inGameName: setup.inGameName,
      accountId: setup.accountId,
      zoneId: setup.zoneId,
      region: setup.region,
      rank: setup.rank,
      rankIcon: setup.rank
        ? (rankIconFor(setup.gameSlug, { name: setup.rank, tier: setup.rankTier }) ?? "")
        : "",
      roles: setup.roles,
      favoriteRoles: setup.favoriteRoles,
    }));
  }
  return profile.gameStats.map((stat) => ({
    slug: gameByName(stat.game)?.slug ?? stat.game,
    name: stat.game,
    inGameName: "",
    accountId: "",
    zoneId: "",
    region: profile.region === "—" ? "" : profile.region,
    rank: [stat.rank.name, stat.tier].filter(Boolean).join(" "),
    rankIcon: stat.rank.icon,
    roles: [stat.mainRole.name],
    favoriteRoles: [stat.mainRole.name],
  }));
}

export default function PlayerProfileView({
  profile,
  matches = [],
}: {
  profile: PlayerProfile;
  /** Real players' completed lobbies; mock profiles use their mock history. */
  matches?: MatchRecord[];
}) {
  // Only the games this player actually added — the tabs used to be a fixed
  // list of four titles, which left most profiles advertising games they
  // don't play.
  const t = useT();
  const locale = useLocale();
  const playerGames = gamesOf(profile);
  const [activeSlug, setActiveSlug] = useState(playerGames[0]?.slug ?? "");
  const activeGame =
    playerGames.find((game) => game.slug === activeSlug) ?? playerGames[0];

  const isOwner = Boolean(profile.isOwner);
  const recentMatches = matches.slice(0, 3);
  const lastMatch = matches[0]
    ? format(t.profile.lastMatch, { when: formatAgo(t, matches[0].endedAt) })
    : null;
  const editHref = "/profile/me/edit";
  const { percent, gaps } = profileCompleteness(profile);
  const hasReviews = profile.reviewCount > 0;
  // Only real profiles know how many different players rated them.
  const isNew = profile.raterCount !== undefined && isNewPlayer(profile.raterCount);
  const newPlayerBadge = isNew && (
    <span
      title={format(t.profile.newPlayerTitle, { count: NEW_PLAYER_RATERS })}
      className="rounded-md bg-brand/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand"
    >
      {t.profile.newPlayer}
    </span>
  );

  return (
    <div className="flex flex-col gap-4">
      <BackLink label={t.profile.backToLobbies} href="/lfg/valorant" />

      <div className="overflow-hidden rounded-2xl border border-border-strong bg-bg-page">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-default bg-bg-card-alt p-5 sm:p-6">
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              <div className="size-16 overflow-hidden rounded-full border-2 border-brand p-0.5 sm:size-20">
                {profile.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element -- profile avatar, no benefit from next/image optimization
                  <img
                    src={profile.avatar}
                    alt=""
                    className="size-full rounded-full object-cover"
                  />
                ) : (
                  <span className="flex size-full items-center justify-center rounded-full bg-brand/15 text-xl font-bold text-brand sm:text-2xl">
                    {profile.username.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              {profile.isOnline && (
                <span className="absolute bottom-0 right-0 flex size-4 items-center justify-center rounded-full border-2 border-bg-card-alt bg-bg-card-alt">
                  {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
                  <img
                    src="/icons/status-dot-online.svg"
                    alt={t.profile.online}
                    className="size-2"
                  />
                </span>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <h1 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                {profile.username}
              </h1>
              {hasReviews ? (
                <div className="flex flex-wrap items-center gap-2">
                  <StarRow score={profile.ratingScore} />
                  <RatingBadge
                    showStar={false}
                    value={profile.ratingScore}
                    raters={profile.raterCount ?? profile.reviewCount}
                    className="text-sm"
                  />
                  {newPlayerBadge}
                </div>
              ) : (
                // A 0.0 with five grey stars reads as a terrible player, not
                // as a new one — so an unrated account says so in words.
                <div className="flex flex-wrap items-center gap-2">
                  {newPlayerBadge}
                  <span className="text-[11px] italic text-text-muted/70">
                    {isOwner
                      ? t.profile.noRatingsYetHint
                      : t.profile.noRatingsYet}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isOwner ? (
              <Link
                href="/profile/me/edit"
                className="flex h-10 items-center justify-center rounded-lg bg-brand px-5 text-xs font-bold text-white transition-opacity hover:opacity-90"
              >
                {t.profile.editProfile}
              </Link>
            ) : (
              <>
                <Link
                  href={`/profile/${profile.slug}/report`}
                  className="flex h-10 items-center justify-center rounded-lg border border-border-strong px-4 text-xs font-semibold text-text-muted transition-colors hover:border-danger hover:text-danger"
                >
                  {t.profile.report}
                </Link>
                <ProfileFriendButton
                  targetId={profile.userId}
                  targetName={profile.username}
                />
                <Link
                  href={`/messages?user=${encodeURIComponent(profile.slug)}&name=${encodeURIComponent(profile.username)}&avatar=${encodeURIComponent(profile.avatar)}`}
                  className="flex h-10 items-center justify-center rounded-lg bg-brand px-5 text-xs font-bold text-white transition-opacity hover:opacity-90"
                >
                  {t.profile.message}
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-6 p-5 sm:p-6">
          {/*
            Owner-only nudge. A brand-new account is mostly blank, and the
            quickest way to make a profile real is to say exactly what is
            missing and why it matters — rather than leaving the person to
            guess which of the dimmed fields are worth filling in.
          */}
          {isOwner && gaps.length > 0 && (
            <section className="flex flex-col gap-3 rounded-2xl border border-brand/25 bg-brand/[0.05] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <h2 className="text-sm font-bold text-white">
                    {format(t.profile.profilePercent, { percent })}
                  </h2>
                  <p className="text-[11px] text-text-muted">
                    {gaps.length === 1
                      ? t.profile.thingsLeftOne
                      : format(t.profile.thingsLeft, { count: gaps.length })}
                  </p>
                </div>
                <Link
                  href={editHref}
                  className="flex h-9 shrink-0 items-center justify-center rounded-lg bg-brand px-4 text-xs font-bold text-white transition-opacity hover:opacity-90"
                >
                  {t.profile.completeProfile}
                </Link>
              </div>

              <div
                className="h-1.5 overflow-hidden rounded-full bg-white/10"
                role="progressbar"
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={t.profile.profileCompleteness}
              >
                <div
                  className="h-full rounded-full bg-brand transition-[width]"
                  style={{ width: `${percent}%` }}
                />
              </div>

              <ul className="flex flex-wrap gap-1.5">
                {gaps.map((gap) => (
                  <li
                    key={gap.key}
                    title={t.profile[gap.hintKey]}
                    className="rounded-full border border-border-default px-2.5 py-1 text-[10px] font-semibold text-text-muted"
                  >
                    {t.profile[gap.labelKey]}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="flex flex-col gap-4 rounded-2xl border border-border-default bg-bg-card-alt p-5">
              <h2 className={sectionHeading}>{t.profile.playerDossier}</h2>
              <div className="grid grid-cols-2 gap-x-4 gap-y-4">
                <div className="flex flex-col gap-1">
                  <span className={fieldLabel}>{t.profile.age}</span>
                  {profile.dossier.age ? (
                    <span className="text-xs text-white">
                      {format(t.profile.years, { count: profile.dossier.age })}
                    </span>
                  ) : (
                    <NotSetOrAdd isOwner={isOwner} href={editHref} />
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <span className={fieldLabel}>{t.profile.gender}</span>
                  {profile.dossier.gender ? (
                    <span className="text-xs text-white">
                      {genderLabel(t, profile.dossier.gender)}
                    </span>
                  ) : (
                    <NotSetOrAdd isOwner={isOwner} href={editHref} />
                  )}
                </div>
                <div className="col-span-2 flex flex-col gap-1">
                  <span className={fieldLabel}>{t.profile.playstyle}</span>
                  {profile.playstyle ? (
                    // A five-segment bar, like a health bar, with the word
                    // beside it so "3 of 5" still reads as "Balanced".
                    <div
                      className="flex items-center gap-2.5"
                      role="img"
                      aria-label={format(t.profile.playstyleOf, {
                        value: profile.playstyle,
                        label: t.profile[playstyleLabelKeys[profile.playstyle - 1]],
                      })}
                    >
                      <div className="flex w-full max-w-[160px] gap-1">
                        {[1, 2, 3, 4, 5].map((step) => (
                          <span
                            key={step}
                            className={`h-2 flex-1 rounded-sm ${
                              step <= (profile.playstyle ?? 0) ? "bg-brand" : "bg-white/10"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="whitespace-nowrap text-xs text-white">
                        {t.profile[playstyleLabelKeys[profile.playstyle - 1]]}
                      </span>
                    </div>
                  ) : (
                    <NotSetOrAdd isOwner={isOwner} href={editHref} />
                  )}
                </div>
                <div className="col-span-2 flex flex-col gap-1.5">
                  <span className={fieldLabel}>{t.profile.personality}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.personalityTags.length === 0 && (
                      <NotSetOrAdd isOwner={isOwner} href={editHref} />
                    )}
                    {profile.personalityTags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold text-text-subtle"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="col-span-2 flex flex-col gap-1">
                  <span className={fieldLabel}>{t.profile.languages}</span>
                  {profile.dossier.languages ? (
                    <span className="text-xs text-white">
                      {profile.dossier.languages}
                    </span>
                  ) : (
                    <NotSetOrAdd isOwner={isOwner} href={editHref} />
                  )}
                </div>
                <div className="col-span-2 flex flex-col gap-1">
                  <span className={fieldLabel}>{t.profile.availability}</span>
                  <div className="flex items-center gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
                    <img
                      src="/icons/player-clock.svg"
                      alt=""
                      className="size-3"
                    />
                    {profile.dossier.availability ? (
                      <span className="text-xs text-white">
                        {formatAvailability(
                          t,
                          locale,
                          profile.dossier.availability,
                        )}
                      </span>
                    ) : (
                      <NotSetOrAdd
                        isOwner={isOwner}
                        href={editHref}
                        action={t.profile.addPlayHours}
                        label={t.profile.playHoursNotSet}
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3 rounded-2xl border border-border-default bg-bg-card-alt p-5">
              <h2 className={sectionHeading}>{t.profile.connections}</h2>
              {/* Every account you can link is listed: the linked ones first,
                  then the rest dimmed, so what's missing is visible too. */}
              <div className="flex flex-col gap-2">
                {profile.connections.map((account) => (
                  <div
                    key={account.provider}
                    className="flex items-center gap-3 rounded-lg border border-border-default bg-bg-page px-3 py-2.5"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
                    <img
                      src={account.icon}
                      alt=""
                      className="h-5 w-6 object-contain"
                    />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="text-[10px] font-bold uppercase tracking-tight text-text-muted">
                        {account.label}
                      </span>
                      <span className="truncate text-xs font-bold text-white">
                        {account.handle}
                      </span>
                    </div>
                    <span className="shrink-0 rounded-md bg-brand/15 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-brand">
                      {t.profile.connected}
                    </span>
                  </div>
                ))}
                {connectProviders
                  .filter(
                    (provider) =>
                      !profile.connections.some(
                        (account) => account.provider === provider.id
                      )
                  )
                  .map((provider) => (
                    <div
                      key={provider.id}
                      className="flex items-center gap-3 rounded-lg border border-dashed border-border-default px-3 py-2.5"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
                      <img
                        src={provider.icon}
                        alt=""
                        className="h-5 w-6 object-contain opacity-40"
                      />
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="text-[10px] font-bold uppercase tracking-tight text-text-muted">
                          {provider.label}
                        </span>
                        <NotSet label={t.profile.notConnected} />
                      </div>
                      {isOwner && (
                        // Linking isn't live yet, so this can't do anything.
                        <button
                          type="button"
                          disabled
                          title={t.profile.linkingNotLive}
                          className="shrink-0 cursor-not-allowed rounded-md border border-border-strong px-2.5 py-1 text-[11px] font-bold text-text-muted opacity-60"
                        >
                          {t.profile.connect}
                        </button>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          </div>

          {/* The indicator respondents found most useful (63.8%). Real
              profiles only: mock ones have no sanctions to read. */}
          {profile.sanctions && (
            <section className="flex flex-col gap-3 rounded-2xl border border-border-default bg-bg-card-alt p-5">
              <h2 className={sectionHeading}>{t.profile.sanctionHistory}</h2>
              {profile.sanctions.length === 0 ? (
                <p className="flex items-center gap-2 text-xs text-text-subtle">
                  <span aria-hidden className="size-1.5 rounded-full bg-success" />
                  {t.profile.noSanctions}
                </p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {profile.sanctions.map((entry) => (
                    <li
                      key={`${entry.type}-${entry.issuedAt}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-default bg-bg-page px-3 py-2.5"
                    >
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="text-xs font-bold text-white">
                          {entry.type === "warning"
                            ? t.profile.warning
                            : t.profile.suspension}
                          <span className="font-normal text-text-subtle"> · {entry.reason}</span>
                        </span>
                        <span className="text-[11px] text-text-muted">
                          {sanctionDates(entry)}
                        </span>
                      </div>
                      {entry.active && (
                        <span className="shrink-0 rounded-md bg-danger/15 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-danger">
                          {t.profile.active}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          <div className="flex flex-col overflow-hidden rounded-2xl border border-border-default bg-bg-card-alt">
            {playerGames.length > 0 && (
              <div className="flex items-center justify-between gap-3 border-b border-border-default px-2.5">
                <div className="flex overflow-x-auto">
                  {playerGames.map((game) => (
                    <button
                      key={game.slug}
                      type="button"
                      onClick={() => setActiveSlug(game.slug)}
                      className={`shrink-0 whitespace-nowrap border-b-2 px-3.5 py-2.5 text-[11px] font-bold transition-colors ${
                        activeGame?.slug === game.slug
                          ? "border-brand text-white"
                          : "border-transparent text-text-muted hover:text-white"
                      }`}
                    >
                      {game.name}
                    </button>
                  ))}
                </div>
                {isOwner && (
                  <Link
                    href={editHref}
                    className="shrink-0 pr-3.5 text-[10px] font-bold uppercase tracking-wide text-brand hover:underline"
                  >
                    {t.profile.editGames}
                  </Link>
                )}
              </div>
            )}

            <div className="p-6">
              {!activeGame ? (
                <EmptyState
                  title={t.profile.noGamesAdded}
                  description={
                    isOwner
                      ? t.profile.addGamesLongHint
                      : format(t.profile.noGamesOther, {
                          name: profile.username,
                        })
                  }
                  action={
                    isOwner
                      ? { label: t.profile.addAGame, href: editHref }
                      : undefined
                  }
                  size="sm"
                />
              ) : (
                <GameSummaryCard
                  game={activeGame}
                  isOwner={isOwner}
                  editHref={editHref}
                />
              )}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className={sectionHeading}>
                {t.profile.recentMatchHistory}
              </h2>
              {matches.length > 0 && (
                <Link
                  href={`/profile/${profile.slug}/matches`}
                  className="text-[10px] font-bold uppercase tracking-wide text-brand hover:underline"
                >
                  {t.profile.viewAllMatches}
                </Link>
              )}
            </div>
            <MatchHistoryList
              matches={recentMatches}
              slug={profile.slug}
              isOwner={isOwner}
              owner={{ name: profile.username, avatar: profile.avatar }}
              compact
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-default bg-bg-card-alt px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5 text-[11px] italic text-text-muted">
            <span>
              {format(t.profile.memberSince, { date: profile.memberSince })}
            </span>
            <span className="size-1 rounded-full bg-border-strong" />
            <span className={lastMatch ? "" : "opacity-60"}>
              {lastMatch ?? t.profile.noMatchesYet}
            </span>
          </div>
          {profile.region !== "—" && (
            <div className="flex items-center gap-1.5 text-[11px] text-text-muted">
              {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
              <img src="/icons/lfg-region.svg" alt="" className="size-2.5" />
              {format(t.profile.regionSuffix, { region: profile.region })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
