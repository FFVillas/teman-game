"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { LfgTeam } from "@/data/lfg-teams";
import { modeStyles } from "@/data/mode-badges";
import RankRangeBadge from "./RankRangeBadge";
import PlayerAvatar from "./PlayerAvatar";
import RatingBadge from "@/components/RatingBadge";
import { profileHrefFor } from "@/data/profile-lookup";
import LobbyLookingFor from "./LobbyLookingFor";
import { roleIconFor } from "@/data/role-icons";
import { useAuth } from "@/contexts/AuthContext";
import { createClient } from "@/lib/supabase/client";
import { applyToLobby, fetchMyCurrentLobby } from "@/lib/lobbies";
import { withNext } from "@/lib/auth-redirect";
import type { GameInfo } from "@/lib/games";
import { describeBounds, ordinalFits, teamJoinBounds, tiersOf } from "@/lib/ranks";
import { useT } from "@/i18n/client";
import { format } from "@/i18n/format";
import { formatNodes } from "@/i18n/nodes";
import { lobbyErrorText } from "@/lib/lobbies";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { coverPosition } from "@/data/lfg-covers";

const viewerStateCopy: Record<
  NonNullable<LfgTeam["viewerState"]>,
  { titleKey: keyof Dictionary["lfg"]; bodyKey: keyof Dictionary["lfg"] }
> = {
  leader: { titleKey: "stateLeaderTitle", bodyKey: "stateLeaderBody" },
  member: { titleKey: "stateMemberTitle", bodyKey: "stateMemberBody" },
  pending: { titleKey: "statePendingTitle", bodyKey: "statePendingBody" },
  declined: { titleKey: "stateDeclinedTitle", bodyKey: "stateDeclinedBody" },
};

/** Shown instead of the apply form when the viewer already has a place here. */
function ViewerStatePanel({ team, t }: { team: LfgTeam; t: Dictionary }) {
  if (!team.viewerState) return null;
  const copy = viewerStateCopy[team.viewerState];
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-bg-card-alt p-4">
      <h2 className="text-sm font-bold text-white">{t.lfg[copy.titleKey]}</h2>
      <p className="text-xs leading-relaxed text-text-muted">
        {t.lfg[copy.bodyKey]}
      </p>
      <Link
        href={`/lfg/${team.game}/lobby/${team.id}`}
        className="flex h-11 items-center justify-center rounded-xl bg-brand text-[13px] font-bold text-white transition-opacity hover:opacity-90"
      >
        {team.viewerState === "leader" ? t.lfg.manageLobby : t.lfg.openLobby}
      </Link>
    </section>
  );
}

interface RequestToJoinModalProps {
  team: LfgTeam;
  onClose: () => void;
  /** The game's ranks, to check whether the viewer's rank fits. */
  game?: GameInfo;
  /** The signed-in viewer's rank in this game, e.g. "Gold 2"; "" if unknown. */
  myRank?: string;
}

export default function RequestToJoinModal({
  team,
  onClose,
  game,
  myRank,
}: RequestToJoinModalProps) {
  // Only games that define roles ask for one (Valorant, League, Mobile
  // Legends); the roles are the database's, not a fixed list.
  const roles = game?.roles ?? [];
  const [selectedRole, setSelectedRole] = useState(
    team.lookingFor[0]?.name ?? roles[0]?.name ?? ""
  );
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const t = useT();
  const mode = modeStyles[team.mode];
  const emptySlots = Math.max(team.slotsTotal - team.members.length, 0);

  // The card only shows the range the leader typed. Whether *you* can join
  // right now is checked here, where it matters: the game's party rule applied
  // to who is already in, plus that range (see lib/ranks.ts). Real lobbies
  // carry everyone's rank; mock ones only know the leader's.
  const tiers = useMemo(() => tiersOf(game?.ranks ?? []), [game]);
  const viewerOrdinal =
    game?.ranks.find((rank) => rank.name === myRank)?.ordinal ?? null;
  const joinBounds = teamJoinBounds(team, game);
  // Unranked or signed-out viewers always pass: the game decides at queue time.
  const rankFits = ordinalFits(viewerOrdinal, joinBounds);

  // One live lobby at a time: someone already leading or playing in another
  // live lobby can't ask to join this one (apply_to_lobby refuses it too, with
  // already_in_live_lobby). Scheduled lobbies are for later, so they stay open.
  const [busyIn, setBusyIn] = useState<{ id: string; name: string; game: string } | null>(
    null,
  );
  useEffect(() => {
    if (!user || team.viewerState || !team.status.isLive) return;
    let cancelled = false;
    fetchMyCurrentLobby(createClient(), user.id).then((lobby) => {
      if (!cancelled && lobby && lobby.id !== team.id) setBusyIn(lobby);
    });
    return () => {
      cancelled = true;
    };
  }, [user, team.id, team.viewerState, team.status.isLive]);
  const canApply = rankFits && !busyIn;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!canApply || sending) return;

    // Mock lobbies (the ones in src/data) have nothing to apply to.
    if (team.leaderId) {
      if (!user) {
        setSendError(t.lfg.logInToApply);
        return;
      }
      const roleId = roles.find((role) => role.name === selectedRole)?.id ?? null;
      setSending(true);
      setSendError(null);
      const failure = await applyToLobby(createClient(), team.id, roleId, message);
      setSending(false);
      if (failure) {
        setSendError(lobbyErrorText(t, failure));
        return;
      }
      router.refresh();
    }

    // No pop-up: closing the dialog shows the lobby with "Application sent".
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={format(t.lfg.requestToJoinFor, { name: team.name })}
        className="max-h-[95dvh] w-full max-w-[750px] overflow-y-auto"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="mb-3 flex items-center gap-1.5 text-xs font-medium text-text-muted transition-colors hover:text-white"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
          <img src="/icons/lfg-back-arrow.svg" alt="" className="size-3.5" />
          {t.lfg.backToLobbies}
        </button>

        <div className="rounded-2xl border-2 border-white/15 bg-bg-card-alt p-5 sm:p-6 lg:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-stretch">
            <div className="flex flex-1 flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <h1 className="text-lg font-extrabold text-white sm:text-xl">
                  {team.viewerState ? team.name : t.lfg.requestToJoin}
                </h1>
                {!team.viewerState && (
                  <p className="text-[11px] text-text-muted sm:text-xs">
                    {t.lfg.requestIntro}
                  </p>
                )}
                {/* How the lobby plays and the tags it wants, read before
                    writing to the leader. */}
                <LobbyLookingFor team={team} className="pt-1.5" />
              </div>

              {team.viewerState ? (
                <ViewerStatePanel team={team} t={t} />
              ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <section className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-bg-card-alt p-4">
                  <h2 className="text-[11px] font-bold uppercase tracking-widest text-text-muted">
                    {t.lfg.objectives}
                  </h2>
                  <p className="text-xs text-white">
                    {team.bio ?? format(t.lfg.defaultBio, { name: team.name })}
                  </p>
                </section>

                {roles.length > 0 && (
                <section className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-bg-card-alt p-4">
                  <h2 className="text-[11px] font-bold uppercase tracking-widest text-text-muted">
                    {t.lfg.selectRole}
                  </h2>
                  <div className="flex flex-wrap gap-1.5">
                    {roles.map((role) => {
                      const isSelected = role.name === selectedRole;
                      const roleIcon = roleIconFor(team.game, role.name);
                      return (
                        <button
                          key={role.id}
                          type="button"
                          onClick={() => setSelectedRole(role.name)}
                          aria-pressed={isSelected}
                          className={`flex items-center justify-center gap-1.5 rounded-lg border-2 px-3 py-1.5 transition-colors ${
                            isSelected
                              ? "border-brand bg-brand/10 text-white"
                              : "border-white/10 bg-bg-page text-text-muted opacity-60 hover:opacity-100"
                          }`}
                        >
                          {roleIcon && (
                            // eslint-disable-next-line @next/next/no-img-element -- static icon, no benefit from next/image optimization
                            <img src={roleIcon} alt="" className="size-3.5 shrink-0" />
                          )}
                          <span className="whitespace-nowrap text-[11px] font-bold">
                            {role.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
                )}

                <section className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-bg-card-alt p-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[11px] font-bold uppercase tracking-widest text-text-muted">
                      {t.lfg.messageToLeader}
                    </h2>
                    <span className="text-[10px] italic text-text-muted/50">
                      {t.lfg.optional}
                    </span>
                  </div>
                  <textarea
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder={
                      selectedRole
                        ? format(t.lfg.messagePlaceholderRole, {
                            role: selectedRole,
                          })
                        : t.lfg.messagePlaceholder
                    }
                    rows={2}
                    className="w-full resize-none rounded-lg border border-white/10 bg-bg-page p-3 text-xs text-white placeholder:text-text-muted focus:outline-none focus:ring-1 focus:ring-brand"
                  />
                </section>

                {!rankFits && (
                  <p
                    role="alert"
                    className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-xs leading-relaxed text-danger"
                  >
                    {formatNodes(t.lfg.rankDoesNotFit, {
                      rank: myRank ?? "",
                      accepted: (
                        <span className="font-semibold">
                          {describeBounds(t, tiers, joinBounds)}
                        </span>
                      ),
                    })}
                  </p>
                )}

                {busyIn && (
                  <p
                    role="alert"
                    className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-xs leading-relaxed text-danger"
                  >
                    You&apos;re already in{" "}
                    <Link
                      href={`/lfg/${busyIn.game}/lobby/${busyIn.id}`}
                      className="font-semibold underline"
                    >
                      {busyIn.name}
                    </Link>
                    . Leave or end it before asking to join another lobby.
                  </p>
                )}

                {sendError && (
                  <p
                    role="alert"
                    className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-xs leading-relaxed text-danger"
                  >
                    {sendError}{" "}
                    {!user && (
                      <Link
                        href={withNext("/login", pathname)}
                        className="font-semibold underline"
                      >
                        {t.nav.logIn}
                      </Link>
                    )}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={!canApply || sending}
                  className="flex h-11 items-center justify-center gap-2 rounded-xl bg-brand text-[13px] font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
                  <img
                    src="/icons/lfg-search-btn.svg"
                    alt=""
                    className="size-3.5"
                  />
                  {sending ? t.lfg.sending : t.lfg.applyToJoin}
                </button>
              </form>
              )}
            </div>

            <aside className="flex w-full flex-col gap-3 lg:w-[260px]">
              <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-white/10 bg-bg-card-alt">
                <div className="relative min-h-[140px] w-full flex-1">
                  <Image
                    src={team.cover}
                    alt={team.name}
                    fill
                    sizes="260px"
                    className="object-cover opacity-60"
                    style={{ objectPosition: coverPosition(team.cover) }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-bg-card-alt to-transparent" />
                  <span
                    className={`absolute left-3 top-3 inline-flex w-fit items-center rounded-full border px-3 py-1 text-[9px] font-semibold uppercase tracking-wide ${mode.className}`}
                  >
                    {team.modeLabel ?? t.lfg[mode.labelKey]}
                  </span>
                </div>

                <div className="flex flex-col gap-3 p-4">
                  <div className="flex flex-col gap-0.5">
                    <h3 className="text-lg font-bold text-white">
                      {team.name}
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs text-text-muted">
                      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
                      <img
                        src="/icons/lfg-region.svg"
                        alt=""
                        className="size-3"
                      />
                      {team.region}
                      {team.languages && <> • {team.languages}</>}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[10px] font-bold uppercase tracking-wide text-text-muted">
                        {t.lfg.members}
                      </h4>
                      <span className="text-xs font-bold text-white">
                        {team.slotsFilled}/{team.slotsTotal}
                      </span>
                    </div>
                    {/* One row per member, the leader first with the crown (it
                        used to have its own "Lobby Leader" block as well, which
                        showed them twice). Picture and name open the profile;
                        the rating is the same badge the lobby roster uses. */}
                    <ul className="flex flex-col gap-1">
                      {team.members.map((member, index) => {
                        const name = member.name ?? t.lfg.aPlayer;
                        const href = member.name ? profileHrefFor(member.name) : null;
                        const isLeader = index === 0;
                        const avatar = (
                          <PlayerAvatar
                            src={member.avatar}
                            name={name}
                            className={`size-8 shrink-0 text-xs ${isLeader ? "border border-brand" : ""}`}
                          />
                        );
                        return (
                          <li
                            key={member.id}
                            className="flex items-center gap-2 rounded-lg px-1 py-1"
                          >
                            {href ? (
                              <Link
                                href={href}
                                aria-label={format(t.lfg.profileOf, { name })}
                                className="shrink-0 rounded-full transition-opacity hover:opacity-80"
                              >
                                {avatar}
                              </Link>
                            ) : (
                              avatar
                            )}
                            <div className="flex min-w-0 flex-1 flex-col">
                              <span className="flex min-w-0 items-center gap-1">
                                {href ? (
                                  <Link
                                    href={href}
                                    className="truncate text-xs font-bold text-white hover:text-brand hover:underline"
                                  >
                                    {name}
                                  </Link>
                                ) : (
                                  <span className="truncate text-xs font-bold text-white">
                                    {name}
                                  </span>
                                )}
                                {isLeader && (
                                  // eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization
                                  <img
                                    src="/icons/lfg-crown.svg"
                                    alt={t.lfg.leader}
                                    title={t.lfg.leader}
                                    className="size-3.5 shrink-0"
                                  />
                                )}
                              </span>
                              <span className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-text-muted">
                                {isLeader && team.rank.name && (
                                  <span className="flex items-center gap-1">
                                    {team.rank.icon && (
                                      // eslint-disable-next-line @next/next/no-img-element -- static badge icon, no benefit from next/image optimization
                                      <img src={team.rank.icon} alt="" className="size-3" />
                                    )}
                                    <span className={`font-bold ${team.rank.colorClass}`}>
                                      {team.rank.name}
                                    </span>
                                    <span aria-hidden>·</span>
                                  </span>
                                )}
                                {member.rating == null ? (
                                  <span className="italic text-text-muted/70">
                                    {t.lobby.noRatingsYet}
                                  </span>
                                ) : (
                                  <RatingBadge value={member.rating} raters={member.raters} />
                                )}
                              </span>
                            </div>
                          </li>
                        );
                      })}
                      {emptySlots > 0 && (
                        <li className="flex items-center gap-2 px-1 py-1 text-[11px] text-text-muted">
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-dashed border-white/20">
                            {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
                            <img src="/icons/lfg-avatar-more.svg" alt="" className="size-2.5" />
                          </span>
                          {emptySlots === 1
                            ? t.lfg.openSlotOne
                            : format(t.lfg.openSlots, { count: emptySlots })}
                        </li>
                      )}
                    </ul>
                  </div>

                  <div className="flex flex-col gap-1.5 border-t border-white/5 pt-3">
                    <h4 className="text-[10px] font-bold uppercase tracking-wide text-text-muted">
                      {t.lfg.lobbyRequirements}
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {team.micRequired && (
                        <span className="flex items-center gap-1 rounded-full bg-[#10b981]/10 px-2.5 py-1 text-[11px] font-semibold text-[#10b981]">
                          {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
                          <img
                            src="/icons/lfg-mic.svg"
                            alt=""
                            className="h-2 w-1.5"
                          />
                          {t.lfg.micRequired}
                        </span>
                      )}
                      <span className="rounded-full bg-brand/10 px-2.5 py-1">
                        <RankRangeBadge
                          range={team.rankRange}
                          ranks={game?.ranks}
                          gameSlug={team.game}
                        />
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-dashed border-white/10 p-3 text-center text-[11px] leading-4 text-text-muted">
                {t.lfg.answerNotice}
              </div>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}
