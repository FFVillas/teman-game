"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BackLink from "@/components/BackLink";
import LiveRefresh from "@/components/LiveRefresh";
import RankRangeBadge from "@/components/lfg/RankRangeBadge";
import RequestToJoinModal from "@/components/lfg/RequestToJoinModal";
import { useNotifications } from "@/contexts/NotificationContext";
import type {
  LobbyApplication,
  LobbyMember,
  LobbyViewerRole,
  ReportTarget,
} from "@/data/lfg-lobby";
import { roleIconFor } from "@/data/role-icons";
import type { GameInfo } from "@/lib/games";
import {
  closeLobby,
  leaveLobby,
  removeMember,
  reopenLobby,
  respondToApplication,
  respondToInvite,
  startLobby,
  type LobbyDetailData,
  type LobbyPerson,
} from "@/lib/lobbies";
import { withNext } from "@/lib/auth-redirect";
import { createClient } from "@/lib/supabase/client";
import { useRating } from "@/lib/use-rating";
import LobbyApplications from "./LobbyApplications";
import RealLobbyChat from "./RealLobbyChat";
import LobbyHeader from "./LobbyHeader";
import LobbyMembers from "./LobbyMembers";
import RealInvitePlayersModal from "./RealInvitePlayersModal";
import RatingModal from "./RatingModal";
import { useT, useLocale } from "@/i18n/client";
import { lobbyStatusLabel } from "@/lib/lobby-status";
import { format } from "@/i18n/format";
import { lobbyErrorText, type LobbyErrorCode } from "@/lib/lobbies";
import type { Locale } from "@/i18n/config";
import EndLobbyDialog from "./EndLobbyDialog";
import ConfirmDialog from "./ConfirmDialog";
import { WithdrawDialog } from "@/components/lfg/CancelRequestButton";
import { INVITES_PER_OPEN_SLOT } from "@/lib/lobbies";
import LobbyLookingFor from "@/components/lfg/LobbyLookingFor";

/**
 * "Oct 6, 21:12" / "6 Okt 21.12" in UTC+7, the same 24-hour clock the create
 * form uses. The locale decides the month's name, so it is passed in rather
 * than hardcoded to `en-US`.
 */
function when(locale: Locale, iso: string): string {
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", {
    timeZone: "Asia/Jakarta",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
}

/**
 * A lobby from the database, in the same layout as the mock lobby screen
 * (`LobbyDetail`): header, roster, join requests. The statuses line up like
 * this: recruiting (live in the database) is the screen's "Forming", started
 * is its "Live", an ended lobby is "Completed", a cancelled one "Closed".
 * Invitations are real: the leader picks players in `RealInvitePlayersModal`,
 * up to two per open slot (an invite does not hold a slot: the first to
 * accept gets it, and the rest lapse once the lobby is full), and the invited
 * player answers here or from the bell. Once a lobby has ended, everyone who played
 * rates the others here (`submit_review`), or later from their match
 * history. Microphone state is left out: nothing records it. The chat on the
 * right is real (see RealLobbyChat).
 */
export default function RealLobbyDetail({
  data,
  game,
  viewerId,
  myRank,
}: {
  data: LobbyDetailData;
  game: GameInfo;
  viewerId: string | null;
  myRank: string;
}) {
  const {
    team,
    members: people,
    applications,
    voiceUrl,
    invites,
    myInvite,
    ratingQueue,
    ratingsClosed,
    minLobbyMinutes,
  } = data;
  const t = useT();
  const locale = useLocale();
  const router = useRouter();
  const { toast } = useNotifications();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<"close" | "leave" | "remove" | null>(
    null,
  );
  const [removeTarget, setRemoveTarget] = useState<{ id: string; name: string } | null>(
    null,
  );
  const [applying, setApplying] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [rating, setRating] = useState(false);
  const { tagsFor, saveReview, saveReport } = useRating(
    team.id,
    ratingQueue.map((person) => person.id),
  );

  // The rating pop-up opens by itself the moment the lobby has ended (the page
  // re-reads itself live, so members see it too), once per lobby and tab:
  // skipping it doesn't bring it back on every refresh; "Rate teammates" on
  // the banner still does.
  const canRateNow = Boolean(team.completed) && ratingQueue.length > 0;
  useEffect(() => {
    if (!canRateNow) return;
    const key = `rating-prompted:${team.id}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // Storage blocked: still offer it, it just may come back on refresh.
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- opening a dialog in reaction to the lobby ending
    setRating(true);
  }, [canRateNow, team.id]);

  const state = team.viewerState;
  const isLeader = state === "leader";
  const closed = Boolean(team.closed);
  const completed = Boolean(team.completed);
  const started = Boolean(team.started);
  const over = closed || started;
  const isFull = people.length >= team.slotsTotal;
  // Invites don't hold slots (20261123000200_invites_no_slot.sql): up to two
  // pending per open slot, so one player who never answers doesn't stall the
  // lobby. The database enforces the same number.
  const openSlots = Math.max(team.slotsTotal - people.length, 0);
  const invitesLeft = Math.max(INVITES_PER_OPEN_SLOT * openSlots - invites.length, 0);
  const lobbiesHref = `/lfg/${team.game}`;
  // LobbyHeader's own display vocabulary, not the database's. The two differ
  // on purpose: a lobby the database calls `open` (recruiting) reads as
  // "Forming" on screen, and one it calls `in_progress` reads as "Live".
  const status = completed
    ? "completed"
    : closed
      ? "closed"
      : started
        ? "live"
        : team.status.isLive
          ? "forming"
          : "scheduled";
  const role: LobbyViewerRole = isLeader
    ? "leader"
    : state === "member"
      ? "member"
      : "invited";

  const asMember = (person: LobbyPerson): LobbyMember => ({
    id: person.id,
    name: person.username,
    avatar: person.avatar,
    rank: { name: person.rankName, icon: person.rankIcon, colorClass: "text-white/90" },
    role: person.roleName
      ? { name: person.roleName, icon: roleIconFor(team.game, person.roleName) ?? "" }
      : null,
    isLeader: person.id === team.leaderId,
    reputation: person.reputation,
    raterCount: person.raterCount,
    profileSlug: person.username,
  });
  const members = people.map(asMember);

  const asTarget = (person: LobbyPerson): ReportTarget => ({
    id: person.id,
    name: person.username,
    avatar: person.avatar,
    rank: person.rankIcon
      ? { name: person.rankName, icon: person.rankIcon, colorClass: "text-white/90" }
      : undefined,
  });

  function finishRating() {
    setRating(false);
    router.refresh();
  }

  // Best match first (S_total for the leader, never shown); then oldest first.
  const pending: LobbyApplication[] = applications
    .filter((entry) => entry.status === "pending")
    .sort(
      (a, b) =>
        (b.score ?? -1) - (a.score ?? -1) || a.createdAt.localeCompare(b.createdAt),
    )
    .map((entry) => ({
      id: entry.applicationId,
      status: "pending",
      applicantName: entry.username,
      avatar: entry.avatar,
      rank: { name: entry.rankName, icon: entry.rankIcon, colorClass: "text-white/90" },
      role: entry.roleName
        ? { name: entry.roleName, icon: roleIconFor(team.game, entry.roleName) ?? "" }
        : null,
      reputation: entry.reputation,
      raterCount: entry.raterCount,
      profileSlug: entry.username,
      message: entry.message ?? undefined,
      appliedAgo: when(locale, entry.createdAt),
    }));

  // The database only returns the viewer's own application to them.
  const myApplication =
    state === "pending" || state === "declined"
      ? applications.find((entry) => entry.id === viewerId)
      : undefined;

  async function run(
    action: () => Promise<LobbyErrorCode | null>,
    done?: () => void,
  ) {
    if (busy) return;
    setBusy(true);
    setError(null);
    const failure = await action();
    setBusy(false);
    setConfirming(null);
    if (failure) setError(lobbyErrorText(t, failure));
    else done?.();
    // Refresh either way: after a failure the lobby may have changed under us
    // (someone else was accepted first).
    router.refresh();
  }

  // The roster and the lists update in place, so accepting, declining, leaving
  // and removing someone need no pop-up. Only what isn't visible on screen
  // gets one: starting and ending a lobby.
  const decide = (applicationId: string, accept: boolean) =>
    run(() => respondToApplication(createClient(), applicationId, accept));

  const answerInvite = (accept: boolean) => {
    if (myInvite) run(() => respondToInvite(createClient(), myInvite.id, accept));
  };


  function start() {
    run(
      () => startLobby(createClient(), team.id),
      () =>
        toast({
          tone: "success",
          title: t.lobby.lobbyIsLive,
          body: t.lobby.noNewPlayers,
        }),
    );
  }

  const reopen = () => run(() => reopenLobby(createClient(), team.id));

  function confirmed() {
    if (confirming === "remove" && removeTarget) {
      run(
        () => removeMember(createClient(), team.id, removeTarget.id),
        () => setRemoveTarget(null),
      );
    } else if (confirming === "close") {
      run(
        () => closeLobby(createClient(), team.id),
        () =>
          toast({
            tone: "info",
            title: started ? t.lobby.lobbyEnded : t.lobby.lobbyClosed,
            body: started
              ? t.lobby.chatClosedForEveryone
              : t.lobby.noNewApplications,
          }),
      );
    } else if (confirming === "leave") {
      run(() => leaveLobby(createClient(), team.id));
    }
  }

  // Top right, for people who have no menu: apply, withdraw, log in.
  const topButton =
    "flex h-9 items-center justify-center rounded-lg px-4 text-xs font-bold transition-opacity";
  const topAction =
    isLeader || state === "member" || closed ? undefined : state === "pending" ? (
      <button
        type="button"
        onClick={() => setConfirming("leave")}
        className={`${topButton} border border-white/20 bg-[rgba(15,23,42,0.8)] text-white shadow-md shadow-black/50 backdrop-blur-sm hover:border-danger hover:text-danger`}
      >
        {t.lobby.cancelRequestAction}
      </button>
    ) : state === "declined" || started || myInvite ? null : !viewerId ? (
      <Link
        href={withNext("/login", `/lfg/${team.game}/lobby/${team.id}`)}
        className={`${topButton} bg-brand text-white hover:opacity-90`}
      >
        {t.lobby.logInToApply}
      </Link>
    ) : isFull ? (
      <span className="rounded-lg border border-white/20 bg-[rgba(15,23,42,0.8)] px-3 py-2 text-xs text-text-subtle">
        {t.lobby.lobbyFullAction}
      </span>
    ) : (
      <button
        type="button"
        onClick={() => setApplying(true)}
        className={`${topButton} bg-brand text-white hover:opacity-90`}
      >
        {t.lobby.applyToJoin}
      </button>
    );

  const editHref = `/lfg/${team.game}/lobby/${team.id}/edit`;
  const banner = "flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3";

  return (
    <div className="flex flex-col gap-4">
      {/* Applications, invites, the lobby itself and its system chat lines
          (someone joined, left, the lobby started) all change this page, so
          it re-reads itself when any of them does. */}
      <LiveRefresh
        enabled={Boolean(viewerId)}
        subscriptions={[
          { table: "lobby", filter: `id=eq.${team.id}` },
          { table: "applications", filter: `lobby_id=eq.${team.id}` },
          { table: "lobby_invites", filter: `lobby_id=eq.${team.id}` },
          { table: "lobby_messages", filter: `lobby_id=eq.${team.id}` },
        ]}
      />
      <BackLink label={t.lobby.backToLobbies} href={lobbiesHref} />

      <LobbyHeader
        lobby={{
          cover: team.cover,
          mode: team.mode,
          modeLabel: team.modeLabel,
          name: team.name,
          bio: team.bio,
          region: team.region,
          languages: team.languages,
          micRequired: Boolean(team.micRequired),
          game: team.game,
          scheduledFor:
            status === "scheduled"
              ? lobbyStatusLabel(t, locale, team.status)
              : undefined,
          // Already filtered by the database to the leader and members.
          discordUrl: !closed ? (voiceUrl ?? undefined) : undefined,
        }}
        role={role}
        status={status}
        onStart={start}
        onReopen={reopen}
        onEnd={() => setConfirming("close")}
        onLeave={() => setConfirming("leave")}
        editHref={isLeader && !closed ? editHref : undefined}
        addVoiceHref={isLeader && !closed && !voiceUrl ? editHref : undefined}
        rankSlot={
          <RankRangeBadge range={team.rankRange} ranks={game.ranks} gameSlug={team.game} />
        }
        topAction={topAction}
        lookingFor={<LobbyLookingFor team={team} />}
      />

      {closed && (
        <div className={`${banner} border-border-default bg-bg-card-alt`}>
          <p className="text-xs text-text-muted">
            {!completed
              ? t.lobby.closedBeforeStart
              : ratingQueue.length === 1
                ? t.lobby.endedRateOne
                : ratingQueue.length > 1
                  ? format(t.lobby.endedRateMany, {
                      count: ratingQueue.length,
                    })
                  : ratingsClosed
                    ? format(t.lobby.endedRatingsClosed, {
                        minutes: minLobbyMinutes,
                      })
                    : t.lobby.endedPlain}
          </p>
          <div className="flex items-center gap-2">
            {ratingQueue.length > 0 && (
              <button
                type="button"
                onClick={() => setRating(true)}
                className="flex h-8 items-center rounded-lg bg-brand px-3 text-xs font-bold text-white transition-opacity hover:opacity-90"
              >
                {t.lobby.rateTeammates}
              </button>
            )}
            <Link
              href={lobbiesHref}
              className="flex h-8 items-center rounded-lg border border-border-strong px-3 text-xs font-bold text-text-subtle transition-colors hover:text-white"
            >
              {t.lobby.backToLobbies}
            </Link>
          </div>
        </div>
      )}

      {rating && ratingQueue.length > 0 && (
        <RatingModal
          teammates={ratingQueue.map(asTarget)}
          lobbyName={team.name}
          game={game.name}
          lobbyId={team.id}
          tagsFor={tagsFor}
          onSaveReview={saveReview}
          onSaveReport={saveReport}
          onClose={finishRating}
          onComplete={finishRating}
        />
      )}

      {started && (
        <div className={`${banner} border-border-default bg-bg-card-alt`}>
          <p className="text-xs text-text-muted">
            {isLeader
              ? t.lobby.startedNoNewPlayersLeader
              : t.lobby.startedNoNewPlayers}
          </p>
        </div>
      )}

      {myInvite && !over && !isLeader && state !== "member" && (
        <div className={`${banner} border-brand/30 bg-brand/[0.07]`}>
          <div className="flex flex-col gap-0.5">
            <p className="text-xs font-bold text-white">
              {format(t.lobby.invitedYou, { name: myInvite.inviterName })}
            </p>
            <p className="text-[11px] text-text-muted">
              {format(t.lobby.sentAt, {
                when: when(locale, myInvite.createdAt),
              })}{" "}
              {isFull
                ? t.lobby.lobbyFullRightNow
                : t.lobby.acceptingPutsOnRoster}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy || isFull}
              onClick={() => answerInvite(true)}
              className="flex h-9 items-center rounded-lg bg-brand px-4 text-xs font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t.lobby.accept}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => answerInvite(false)}
              className="flex h-9 items-center rounded-lg border border-border-strong px-4 text-xs font-semibold text-text-muted transition-colors hover:text-white disabled:opacity-50"
            >
              {t.lobby.decline}
            </button>
          </div>
        </div>
      )}

      {myApplication && (
        <div className={`${banner} border-brand/30 bg-brand/[0.07]`}>
          <div className="flex flex-col gap-0.5">
            <p className="text-xs font-bold text-white">
              {myApplication.status === "pending"
                ? t.lobby.applicationWaiting
                : t.lobby.applicationDeclined}
            </p>
            <p className="text-[11px] text-text-muted">
              {myApplication.status === "pending"
                ? format(t.lobby.sentRefresh, {
                    when: when(locale, myApplication.createdAt),
                  })
                : t.lobby.cannotApplyAgain}
            </p>
          </div>
        </div>
      )}

      {confirming === "close" && (
        <EndLobbyDialog
          started={started}
          startedAt={team.startedAt}
          minLobbyMinutes={minLobbyMinutes}
          busy={busy}
          onConfirm={confirmed}
          onClose={() => setConfirming(null)}
        />
      )}

      {/* Every confirmation is a pop-up, never a bar under the header. */}
      {confirming === "leave" && state === "member" && (
        <ConfirmDialog
          title={t.lobby.leaveConfirm}
          body={
            started
              ? t.lobby.leaveStartedBody
              : t.lobby.leaveFormingBody
          }
          confirmLabel={t.lobby.leaveLobby}
          cancelLabel={t.lobby.stay}
          busy={busy}
          onConfirm={confirmed}
          onClose={() => setConfirming(null)}
        />
      )}

      {confirming === "leave" && state === "pending" && (
        <WithdrawDialog
          lobbyName={team.name}
          busy={busy}
          onConfirm={confirmed}
          onClose={() => setConfirming(null)}
        />
      )}

      {confirming === "remove" && (
        <ConfirmDialog
          title={format(t.lobby.removeFromLobby, {
            name: removeTarget?.name ?? t.lobby.thisPlayer,
          })}
          body={t.lobby.removeBody}
          confirmLabel={t.lobby.remove}
          busy={busy}
          onConfirm={confirmed}
          onClose={() => {
            setConfirming(null);
            setRemoveTarget(null);
          }}
        />
      )}

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-xs text-danger"
        >
          {error}
        </p>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-4">
          <LobbyMembers
            members={members}
            slotsTotal={team.slotsTotal}
            currentUserId={viewerId ?? ""}
            canManage={isLeader && !closed}
            onRemove={(id) => {
              const member = members.find((entry) => entry.id === id);
              setRemoveTarget({ id, name: member?.name ?? t.lobby.thisPlayer });
              setConfirming("remove");
            }}
            // Even with every invitation used up: the picker then says so,
            // rather than an open slot that does nothing when tapped.
            onInvite={isLeader && !over ? () => setInviting(true) : undefined}
          />

          {isLeader ? (
            <LobbyApplications
              applications={pending}
              onAccept={(id) => decide(id, true)}
              onReject={(id) => decide(id, false)}
              isFull={isFull || over}
              busy={busy}
            />
          ) : (
            <section className="flex flex-col gap-2 rounded-2xl border border-border-strong bg-bg-card-alt p-5">
              <h2 className="text-[11px] font-bold uppercase tracking-widest text-text-muted">
                {t.lobby.lookingFor}
              </h2>
              {team.lookingFor.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {team.lookingFor.map((wanted) => (
                    <span
                      key={wanted.name}
                      className="flex items-center gap-2 rounded-lg border border-brand/30 bg-brand/10 px-3 py-1.5 text-[11px] font-semibold text-brand"
                    >
                      {wanted.icon && (
                        // eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization
                        <img src={wanted.icon} alt="" className="size-3" />
                      )}
                      {wanted.name}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="pt-1 text-xs text-text-subtle">
                  {t.lobby.anyRole}
                </p>
              )}
              <p className="pt-1 text-[11px] text-text-muted">
                {t.lobby.leaderOnlyAccepts}
              </p>
            </section>
          )}
        </div>

        <RealLobbyChat
          lobbyId={team.id}
          viewerId={viewerId}
          canChat={(isLeader || state === "member") && !closed}
          closed={closed}
          expandHref={`/lfg/${team.game}/lobby/${team.id}/chat`}
          disabledLabel={
            state === "pending"
              ? t.lobby.chatWaitingAccept
              : t.lobby.chatJoinToChat
          }
        />
      </div>

      {inviting && (
        <RealInvitePlayersModal
          team={team}
          game={game}
          excludeIds={[
            ...people.map((person) => person.id),
            ...applications
              .filter((entry) => entry.status === "pending")
              .map((entry) => entry.id),
          ]}
          invitesLeft={invitesLeft}
          invitedIds={invites.map((invite) => invite.id)}
          onInvited={() => router.refresh()}
          onClose={() => setInviting(false)}
        />
      )}

      {applying && (
        <RequestToJoinModal
          team={team}
          game={game}
          myRank={myRank}
          onClose={() => setApplying(false)}
        />
      )}
    </div>
  );
}
