"use client";

import Link from "next/link";
import type { LobbyMember } from "@/data/lfg-lobby";
import PlayerAvatar from "@/components/lfg/PlayerAvatar";
import { useT } from "@/i18n/client";

/** Someone invited who hasn't answered: the mock candidates and real invitees both fit. */
export interface PendingInvite {
  id: string;
  name: string;
  avatar: string;
}

interface LobbyMembersProps {
  members: LobbyMember[];
  slotsTotal: number;
  currentUserId: string;
  /** Leaders can remove members; members just see the roster. */
  canManage: boolean;
  onRemove?: (memberId: string) => void;
  /** Invites that are out but not answered. They sit in open slots. */
  pendingInvites?: PendingInvite[];
  onCancelInvite?: (candidateId: string) => void;
  /** Present only when the viewer may invite (leader, lobby not over). */
  onInvite?: () => void;
}

export default function LobbyMembers({
  members,
  slotsTotal,
  currentUserId,
  canManage,
  onRemove,
  pendingInvites = [],
  onCancelInvite,
  onInvite,
}: LobbyMembersProps) {
  const openSlots = Math.max(slotsTotal - members.length, 0);
  const shownInvites = pendingInvites.slice(0, openSlots);
  const t = useT();
  const emptySlots = openSlots - shownInvites.length;

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-border-strong bg-bg-card-alt p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-[11px] font-bold uppercase tracking-widest text-text-muted">
          {t.lobby.members}
        </h2>
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-white">
            {members.length}/{slotsTotal}
          </span>
          {onInvite && emptySlots > 0 && (
            <button
              type="button"
              onClick={onInvite}
              className="flex h-8 items-center gap-1.5 rounded-lg bg-brand px-3 text-[11px] font-bold text-white transition-opacity hover:opacity-90"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
              <img src="/icons/lobby-invite.svg" alt="" className="size-3.5 brightness-0 invert" />
              {t.lobby.invitePlayers}
            </button>
          )}
        </div>
      </div>

      <ul className="flex flex-col gap-2">
        {members.map((member) => {
          const isMe = member.id === currentUserId;
          const slug =
            member.profileSlug ?? member.name;
          const profileHref = isMe ? "/profile/me" : `/profile/${slug ?? ""}`;
          const canLink = isMe || Boolean(slug);

          return (
          <li
            key={member.id}
            className="flex items-center gap-3 rounded-xl border border-border-default bg-bg-page p-3"
          >
            {canLink ? (
              <Link href={profileHref} className="shrink-0">
                <PlayerAvatar
                  src={member.avatar}
                  name={member.name}
                  className={`size-10 text-sm transition-opacity hover:opacity-80 ${
                    member.isLeader ? "border-2 border-brand" : ""
                  }`}
                />
              </Link>
            ) : (
              <PlayerAvatar
                src={member.avatar}
                name={member.name}
                className={`size-10 shrink-0 text-sm ${
                  member.isLeader ? "border-2 border-brand" : ""
                }`}
              />
            )}

            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <div className="flex flex-wrap items-center gap-2">
                {canLink ? (
                  <Link
                    href={profileHref}
                    className="truncate text-sm font-bold text-white hover:text-brand hover:underline"
                  >
                    {member.name}
                  </Link>
                ) : (
                  <span className="truncate text-sm font-bold text-white">
                    {member.name}
                  </span>
                )}
                {member.id === currentUserId && (
                  <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white/70">
                    {t.lobby.you}
                  </span>
                )}
                {member.isLeader && (
                  <span className="rounded bg-brand/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-brand">
                    {t.lobby.leader}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-text-muted">
                <span className="flex items-center gap-1">
                  {member.rank.icon && (
                    // eslint-disable-next-line @next/next/no-img-element -- static badge icon, no benefit from next/image optimization
                    <img src={member.rank.icon} alt="" className="size-3" />
                  )}
                  <span className={`font-bold ${member.rank.colorClass}`}>
                    {member.rank.name}
                  </span>
                </span>
                {member.role && (
                  <span className="flex items-center gap-1">
                    {member.role.icon && (
                      // eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization
                      <img src={member.role.icon} alt="" className="size-3" />
                    )}
                    {member.role.name}
                  </span>
                )}
                {member.reputation === null ? (
                  <span className="italic text-text-muted/70">No ratings yet</span>
                ) : (
                  <span className="flex items-center gap-1 text-star">
                    ★ {member.reputation.toFixed(1)}
                  </span>
                )}
              </div>
            </div>

            {member.micOn !== undefined && (
              // eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization
              <img
                src={member.micOn ? "/icons/lfg-mic.svg" : "/icons/lfg-mic-outline.svg"}
                alt={member.micOn ? t.lobby.micOn : t.lobby.micOff}
                className={`h-3.5 w-2.5 shrink-0 ${member.micOn ? "" : "opacity-40"}`}
              />
            )}

            {canManage && !member.isLeader && (
              <button
                type="button"
                onClick={() => onRemove?.(member.id)}
                className="shrink-0 rounded-md border border-border-strong px-2.5 py-1 text-[11px] font-semibold text-text-muted transition-colors hover:border-danger hover:text-danger"
              >
                {t.lobby.remove}
              </button>
            )}
          </li>
          );
        })}

        {shownInvites.map((invite) => (
          <li
            key={invite.id}
            className="flex items-center gap-3 rounded-xl border border-dashed border-brand/40 bg-brand/[0.04] p-3"
          >
            <PlayerAvatar
              src={invite.avatar}
              name={invite.name}
              className="size-10 shrink-0 text-sm opacity-60"
            />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate text-sm font-bold text-white/80">
                {invite.name}
              </span>
              <span className="text-[11px] text-brand">
                {t.lobby.invitedWaiting}
              </span>
            </div>
            {onCancelInvite && (
              <button
                type="button"
                onClick={() => onCancelInvite(invite.id)}
                className="shrink-0 rounded-md border border-border-strong px-2.5 py-1 text-[11px] font-semibold text-text-muted transition-colors hover:border-danger hover:text-danger"
              >
                {t.common.cancel}
              </button>
            )}
          </li>
        ))}

        {Array.from({ length: emptySlots }).map((_, index) =>
          onInvite ? (
            // The leader's open slots are the most natural "add" button: the
            // gap on the roster is exactly where they're looking.
            <li key={index}>
              <button
                type="button"
                onClick={onInvite}
                className="group flex w-full items-center gap-3 rounded-xl border border-dashed border-border-default p-3 text-left transition-colors hover:border-brand/60 hover:bg-brand/[0.04]"
              >
                <div className="flex size-10 items-center justify-center rounded-full bg-white/5 transition-colors group-hover:bg-brand/15">
                  {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
                  <img src="/icons/lfg-plus.svg" alt="" className="size-3" />
                </div>
                <span className="flex flex-col">
                  <span className="text-xs font-semibold text-text-subtle group-hover:text-white">
                    {t.lobby.openSlot}
                  </span>
                  <span className="text-[11px] text-text-muted">
                    {t.lobby.inviteRecommended}
                  </span>
                </span>
              </button>
            </li>
          ) : (
            <li
              key={index}
              className="flex items-center gap-3 rounded-xl border border-dashed border-border-default p-3"
            >
              <div className="flex size-10 items-center justify-center rounded-full bg-white/5">
                {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
                <img src="/icons/lfg-avatar-more.svg" alt="" className="size-3" />
              </div>
              <span className="text-xs text-text-muted">{t.lobby.openSlot}</span>
            </li>
          )
        )}
      </ul>
    </section>
  );
}
