"use client";

import { useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { useAdminData } from "@/contexts/AdminDataContext";
import { useNotifications } from "@/contexts/NotificationContext";
import {
  reportReasonLabel,
  type AdminReport,
  type Sanction,
} from "@/data/admin-moderation";
import {
  accountStatusMeta,
  lobbyStatusMeta,
  reportStatusMeta,
} from "@/data/admin-nav";
import { adminName } from "@/data/admin-accounts";
import {
  accountStatus,
  activeRestriction,
  describeSanction,
  formatAgo,
  formatDate,
  formatDateTime,
  isRestricting,
  reporterCredibility,
  reportsAgainst,
  reportsFiledBy,
  sanctionsFor,
} from "@/lib/admin";
import {
  AdminBadge,
  AdminCard,
  AdminPageHeader,
  Avatar,
  adminButton,
} from "./AdminUi";
import { ReasonModal } from "./AdminModal";
import SanctionModal from "./SanctionModal";
import LowRatingsCard from "./LowRatingsCard";
import { useLocale, useT } from "@/i18n/client";
import { format } from "@/i18n/format";

function ReportList({
  reports,
  emptyLabel,
  personLabel,
}: {
  reports: AdminReport[];
  emptyLabel: string;
  personLabel: (report: AdminReport) => string;
}) {
  const t = useT();
  if (reports.length === 0) {
    return <p className="text-xs text-text-muted">{emptyLabel}</p>;
  }
  return (
    <ul className="flex flex-col divide-y divide-border-subtle">
      {reports.map((report) => {
        const status = reportStatusMeta[report.status];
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
                <span className="truncate text-[11px] text-text-muted">
                  {personLabel(report)} · {formatAgo(t, report.createdAt)}
                </span>
              </div>
              <AdminBadge tone={status.tone}>{t.admin[status.labelKey]}</AdminBadge>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function PlayerRecord({ playerId }: { playerId: string }) {
  const t = useT();
  const locale = useLocale();
  const { toast } = useNotifications();
  const { players, reports, sanctions, lobbies, liftSanction } = useAdminData();
  const [sanctioning, setSanctioning] = useState(false);
  const [lifting, setLifting] = useState<Sanction | null>(null);

  const player = players.find((p) => p.id === playerId);
  if (!player) notFound();

  const status = accountStatus(player.id, sanctions);
  const statusMeta = accountStatusMeta[status];
  const restriction = activeRestriction(player.id, sanctions);
  const history = sanctionsFor(player.id, sanctions);
  const received = reportsAgainst(player.id, reports);
  const filed = reportsFiledBy(player.id, reports);
  const credibility = reporterCredibility(player.id, reports);
  const playerLobbies = lobbies
    .filter((lobby) => lobby.memberIds.includes(player.id) || lobby.leaderId === player.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const nameOf = (id: string) => players.find((p) => p.id === id)?.username ?? id;

  function canLift(sanction: Sanction) {
    if (sanction.liftedAt) return false;
    return sanction.type === "warning" || isRestricting(sanction);
  }

  async function handleLift(reason: string) {
    if (!lifting) return;
    const failure = await liftSanction(lifting.id, reason);
    if (failure) return toast({ tone: "danger", title: t.admin.liftFailed, body: failure });
    setLifting(null);
  }

  return (
    <>
      <AdminPageHeader
        back={{ label: t.admin.allPlayers, href: "/admin/players" }}
        title={
          <span className="flex items-center gap-3">
            <Avatar src={player.avatar} name={player.username} size="lg" dimmed={status === "suspended"} />
            {player.username}
          </span>
        }
        meta={
          <>
            <AdminBadge tone={statusMeta.tone}>{t.admin[statusMeta.labelKey]}</AdminBadge>
            <span className="text-[11px] text-text-muted">
              {player.email} · {player.region} ·{" "}
              {format(t.admin.joinedOn, { when: formatDate(locale, player.joinedAt) })}
            </span>
          </>
        }
        actions={
          <>
            <a
              href={`/profile/${player.id}`}
              target="_blank"
              rel="noreferrer"
              className={adminButton.secondary}
            >
              {t.admin.publicProfile}
              {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
              <img src="/icons/admin-external.svg" alt="" className="size-3 opacity-70" />
            </a>
            {restriction && (
              <button
                type="button"
                onClick={() => setLifting(restriction)}
                className={adminButton.secondary}
              >
                {t.admin.liftSuspension}
              </button>
            )}
            <button
              type="button"
              onClick={() => setSanctioning(true)}
              className={adminButton.primary}
            >
              {t.admin.issueSanction}
            </button>
          </>
        }
      />

      {restriction && (
        <p className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-xs text-danger">
          {format(t.admin.suspendedUntil, {
            when: formatDateTime(locale, restriction.expiresAt!),
            reason: reportReasonLabel(t, restriction.reason).toLowerCase(),
          })}{" "}
          {t.admin.cantLogInOrJoin}
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="flex min-w-0 flex-col gap-4">
          <AdminCard title={t.admin.sanctionHistory}>
            {history.length === 0 ? (
              <p className="text-xs text-text-muted">{t.admin.noSanctions}</p>
            ) : (
              <ol className="flex flex-col gap-2">
                {history.map((sanction) => (
                  <li
                    key={sanction.id}
                    className="flex flex-col gap-2 rounded-xl border border-border-default bg-bg-page p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-bold ${sanction.liftedAt ? "text-text-muted line-through" : "text-white"}`}
                        >
                          {describeSanction(t, sanction)}
                        </span>
                        {isRestricting(sanction) && <AdminBadge tone="danger">{t.admin.inEffect}</AdminBadge>}
                        {sanction.liftedAt && <AdminBadge tone="muted">{t.admin.lifted}</AdminBadge>}
                      </div>
                      {canLift(sanction) && (
                        <button
                          type="button"
                          onClick={() => setLifting(sanction)}
                          className="text-[11px] font-semibold text-brand transition-opacity hover:opacity-80"
                        >
                          {t.admin.lift}
                        </button>
                      )}
                    </div>
                    <span className="text-[11px] text-text-subtle">{sanction.reason}</span>
                    <p className="text-xs leading-relaxed text-text-muted">{sanction.note}</p>
                    <span className="text-[11px] text-text-muted">
                      {adminName(sanction.issuedBy)} ·{" "}
                      {formatDateTime(locale, sanction.issuedAt)}
                      {sanction.expiresAt && !sanction.liftedAt && (
                        <>
                          {format(t.admin.endsAt, {
                            when: formatDateTime(locale, sanction.expiresAt),
                          })}
                        </>
                      )}
                      {sanction.reportIds.length > 0 && (
                        <>
                          {" · "}
                          {sanction.reportIds.map((id, index) => (
                            <span key={id}>
                              {index > 0 && ", "}
                              <Link href={`/admin/reports/${id}`} className="text-brand hover:opacity-80">
                                {id}
                              </Link>
                            </span>
                          ))}
                        </>
                      )}
                    </span>
                    {sanction.liftedAt && (
                      <span className="text-[11px] text-text-muted">
                        {format(t.admin.liftedByLine, {
                          admin: adminName(sanction.liftedBy),
                          when: formatDateTime(locale, sanction.liftedAt),
                          reason: sanction.liftReason ?? "",
                        })}
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </AdminCard>

          <AdminCard
            title={format(t.admin.reportsAgainst, { name: player.username })}
          >
            <ReportList
              reports={received}
              emptyLabel={t.admin.nobodyReported}
              personLabel={(report) =>
                format(t.admin.byName, { name: nameOf(report.reporterId) })
              }
            />
          </AdminCard>

          <AdminCard
            title={format(t.admin.reportsFiledBy, { name: player.username })}
          >
            {credibility.flagged && (
              <p className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-[11px] text-warning">
                {format(t.admin.dismissedOfDecided, {
                  dismissed: credibility.dismissed,
                  decided: credibility.dismissed + credibility.upheld,
                })}
              </p>
            )}
            <ReportList
              reports={filed}
              emptyLabel={t.admin.hasntFiled}
              personLabel={(report) =>
                format(t.admin.againstName, { name: nameOf(report.targetId) })
              }
            />
          </AdminCard>

          <LowRatingsCard playerId={player.id} name={player.username} />
        </div>

        <div className="flex flex-col gap-4">
          <AdminCard title={t.admin.account}>
            <dl className="flex flex-col gap-2.5 text-xs">
              {[
                {
                  label: t.admin.reputation,
                  value: player.reputation
                    ? format(t.admin.reputationFrom, {
                        value: player.reputation.toFixed(1),
                        count: player.reviewCount,
                      })
                    : t.admin.noReviewsYet,
                },
                { label: t.admin.mainGame, value: player.mainGame },
                { label: t.admin.rank, value: player.rank?.name ?? t.admin.notSet },
                { label: t.admin.region, value: player.region },
                { label: t.admin.lastActive, value: formatAgo(t, player.lastActiveAt) },
              ].map((row) => (
                <div key={row.label} className="flex justify-between gap-3">
                  <dt className="text-text-muted">{row.label}</dt>
                  <dd className="text-right font-semibold text-white">{row.value}</dd>
                </div>
              ))}
            </dl>
          </AdminCard>

          <AdminCard title={t.admin.lobbies}>
            {playerLobbies.length === 0 ? (
              <p className="text-xs text-text-muted">{t.admin.noLobbies}</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {playerLobbies.map((lobby) => (
                  <li key={lobby.id}>
                    <Link
                      href={`/admin/lobbies/${lobby.id}`}
                      className="flex items-center justify-between gap-2 transition-opacity hover:opacity-80"
                    >
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-xs font-bold text-white">{lobby.name}</span>
                        <span className="text-[11px] text-text-muted">
                          {lobby.leaderId === player.id
                            ? t.admin.leader
                            : t.admin.member}{" "}
                          ·{" "}
                          {formatAgo(t, lobby.createdAt)}
                        </span>
                      </span>
                      <AdminBadge tone={lobbyStatusMeta[lobby.status].tone}>
                        {t.admin[lobbyStatusMeta[lobby.status].labelKey]}
                      </AdminBadge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </AdminCard>
        </div>
      </div>

      {sanctioning && (
        <SanctionModal player={player} reportIds={[]} onClose={() => setSanctioning(false)} />
      )}

      {lifting && (
        <ReasonModal
          title={format(t.admin.liftX, {
            sanction: describeSanction(t, lifting).toLowerCase(),
          })}
          description={
            lifting.type === "warning"
              ? t.admin.liftWarningBody
              : t.admin.liftSuspensionBody
          }
          placeholder={t.admin.liftPlaceholder}
          confirmLabel={t.admin.liftSanction}
          onConfirm={handleLift}
          onClose={() => setLifting(null)}
        />
      )}
    </>
  );
}
