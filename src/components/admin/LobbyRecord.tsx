"use client";

import { useState } from "react";
import { systemMessageText } from "@/data/lfg-lobby";
import Link from "next/link";
import { notFound } from "next/navigation";
import { useAdminData } from "@/contexts/AdminDataContext";
import { useNotifications } from "@/contexts/NotificationContext";
import { reportReasonLabel, type AdminPlayer } from "@/data/admin-moderation";
import {
  accountStatusMeta,
  lobbyStatusMeta,
  reportStatusMeta,
} from "@/data/admin-nav";
import { adminName } from "@/data/admin-accounts";
import { accountStatus, formatAgo, formatDateTime } from "@/lib/admin";
import {
  AdminBadge,
  AdminCard,
  AdminPageHeader,
  Avatar,
  adminButton,
} from "./AdminUi";
import { ReasonModal } from "./AdminModal";
import { useLocale, useT } from "@/i18n/client";
import { format } from "@/i18n/format";

export default function LobbyRecord({ lobbyId }: { lobbyId: string }) {
  const t = useT();
  const locale = useLocale();
  const { toast } = useNotifications();
  const { lobbies, players, reports, sanctions, closeLobby, removeLobbyMember } =
    useAdminData();
  const [closing, setClosing] = useState(false);
  const [removing, setRemoving] = useState<AdminPlayer | null>(null);

  const lobby = lobbies.find((l) => l.id === lobbyId);
  if (!lobby) notFound();

  const status = lobbyStatusMeta[lobby.status];
  const isActive = lobby.status === "live" || lobby.status === "forming";
  const members = lobby.memberIds
    .map((id) => players.find((p) => p.id === id))
    .filter((p): p is AdminPlayer => Boolean(p));
  const linkedReports = reports
    .filter((r) => r.lobbyId === lobby.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const reportedIds = new Set(linkedReports.map((r) => r.targetId));

  async function handleClose(reason: string) {
    const failure = await closeLobby(lobby!.id, reason);
    if (failure) return toast({ tone: "danger", title: t.admin.closeFailed, body: failure });
    setClosing(false);
  }

  async function handleRemove(reason: string) {
    if (!removing) return;
    const failure = await removeLobbyMember(lobby!.id, removing.id, reason);
    if (failure) return toast({ tone: "danger", title: t.admin.removeFailed, body: failure });
    setRemoving(null);
  }

  return (
    <>
      <AdminPageHeader
        back={{ label: t.admin.allLobbies, href: "/admin/lobbies" }}
        title={lobby.name}
        meta={
          <>
            <AdminBadge tone={status.tone}>{t.admin[status.labelKey]}</AdminBadge>
            <span className="text-[11px] text-text-muted">
              <span className="capitalize">
                {lobby.game} · {lobby.mode}
              </span>{" "}
              · {lobby.region} ·{" "}
              {format(t.admin.createdWhen, { when: formatAgo(t, lobby.createdAt) })}
            </span>
          </>
        }
        actions={
          isActive && (
            <button
              type="button"
              onClick={() => setClosing(true)}
              className={adminButton.ghostDanger}
            >
              {t.admin.closeLobby}
            </button>
          )
        }
      />

      {lobby.status === "closed" && lobby.closedAt && (
        <p className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-xs leading-relaxed text-danger">
          {format(t.admin.closedByLine, {
            admin: adminName(lobby.closedBy),
            when: formatDateTime(locale, lobby.closedAt),
            reason: lobby.closedReason ?? "",
          })}
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          <AdminCard
            title={format(t.admin.roster, {
              count: members.length,
              total: lobby.slotsTotal,
            })}
          >
            {members.length === 0 ? (
              <p className="text-xs text-text-muted">{t.admin.noMembersLeft}</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border-subtle">
                {members.map((member) => {
                  const memberStatus = accountStatus(member.id, sanctions);
                  return (
                    <li key={member.id} className="flex items-center gap-3 py-2.5">
                      <Avatar src={member.avatar} name={member.username} />
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <Link
                          href={`/admin/players/${member.id}`}
                          className="truncate text-xs font-bold text-white hover:text-brand"
                        >
                          {member.username}
                          {member.id === lobby.leaderId && (
                            <span className="ml-2 font-normal text-text-muted">
                              {t.admin.leader}
                            </span>
                          )}
                        </Link>
                        <span className="text-[11px] text-text-muted">
                          {format(t.admin.reputationIs, {
                            value: member.reputation?.toFixed(1) ?? t.time.none,
                          })}
                          {reportedIds.has(member.id) && (
                            <span className="text-warning">{t.admin.reportedInLobby}</span>
                          )}
                        </span>
                      </div>
                      {memberStatus !== "active" && (
                        <AdminBadge tone={accountStatusMeta[memberStatus].tone}>
                          {t.admin[accountStatusMeta[memberStatus].labelKey]}
                        </AdminBadge>
                      )}
                      {isActive && member.id !== lobby.leaderId && (
                        <button
                          type="button"
                          onClick={() => setRemoving(member)}
                          className="text-[11px] font-semibold text-text-muted transition-colors hover:text-danger"
                        >
                          {t.admin.remove}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </AdminCard>

          <AdminCard title={t.admin.reportsFromLobby}>
            {linkedReports.length === 0 ? (
              <p className="text-xs text-text-muted">{t.admin.noReportsFiledHere}</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border-subtle">
                {linkedReports.map((report) => {
                  const reportStatus = reportStatusMeta[report.status];
                  const target = players.find((p) => p.id === report.targetId);
                  return (
                    <li key={report.id}>
                      <Link
                        href={`/admin/reports/${report.id}`}
                        className="flex items-center gap-3 py-2.5 transition-opacity hover:opacity-80"
                      >
                        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="truncate text-xs font-bold text-white">
                            {reportReasonLabel(t, report.reason)}
                          </span>
                          <span className="text-[11px] text-text-muted">
                            {format(t.admin.againstName, {
                              name: target?.username ?? "",
                            })}{" "}
                            · {formatAgo(t, report.createdAt)}
                          </span>
                        </div>
                        <AdminBadge tone={reportStatus.tone}>
                          {t.admin[reportStatus.labelKey]}
                        </AdminBadge>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </AdminCard>
        </div>

        <AdminCard title={t.admin.chatLog} className="self-start">
          {lobby.messages.length === 0 ? (
            <p className="text-xs text-text-muted">{t.admin.noMessagesYet}</p>
          ) : (
            <ol className="flex max-h-[520px] flex-col gap-2 overflow-y-auto pr-1">
              {lobby.messages.map((message) =>
                message.isSystem ? (
                  <li key={message.id} className="py-0.5 text-center text-[11px] text-text-muted">
                    {systemMessageText(t, message)} · {message.sentAt}
                  </li>
                ) : (
                  <li
                    key={message.id}
                    className={`flex gap-2.5 rounded-lg border-l-2 px-2.5 py-1.5 ${
                      reportedIds.has(message.authorId)
                        ? "border-warning/70 bg-warning/[0.06]"
                        : "border-transparent"
                    }`}
                  >
                    {!message.isSystem && <Avatar src={message.avatar ?? ""} name={message.authorName} size="sm" />}
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-[11px] font-bold text-white">
                        {message.authorName}
                        <span className="ml-2 font-normal text-text-muted">{message.sentAt}</span>
                      </span>
                      <span className="text-xs text-text-subtle">{message.body}</span>
                    </div>
                  </li>
                )
              )}
            </ol>
          )}
          <p className="text-[11px] text-text-muted">
            {t.admin.chatReadOnly}
          </p>
        </AdminCard>
      </div>

      {closing && (
        <ReasonModal
          title={format(t.admin.closeX, { lobby: lobby.name })}
          description={t.admin.closeLobbyBody}
          placeholder={t.admin.closePlaceholder}
          hint={t.admin.shownToMembers}
          confirmLabel={t.admin.closeLobby}
          tone="danger"
          onConfirm={handleClose}
          onClose={() => setClosing(false)}
        />
      )}

      {removing && (
        <ReasonModal
          title={format(t.admin.removeX, { name: removing.username })}
          description={format(t.admin.removeBody, { name: removing.username })}
          placeholder={t.admin.removePlaceholder}
          confirmLabel={t.admin.removeMember}
          tone="danger"
          onConfirm={handleRemove}
          onClose={() => setRemoving(null)}
        />
      )}
    </>
  );
}
