"use client";

import { useState } from "react";
import { systemMessageText } from "@/data/lfg-lobby";
import Link from "next/link";
import { notFound } from "next/navigation";
import { useAdminData } from "@/contexts/AdminDataContext";
import { useAuth } from "@/contexts/AuthContext";
import { useNotifications } from "@/contexts/NotificationContext";
import { reasonSeverity, reportReasonLabel } from "@/data/admin-moderation";
import {
  accountStatusMeta,
  lobbyStatusMeta,
  reportSourceKeys,
  reportStatusMeta,
} from "@/data/admin-nav";
import { adminName } from "@/data/admin-accounts";
import {
  accountStatus,
  describeSanction,
  formatAgo,
  formatDate,
  formatDateTime,
  isUnresolved,
  reportsAgainst,
  reporterCredibility,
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
import EvidenceFile from "./EvidenceFile";
import LowRatingsCard from "./LowRatingsCard";
import { useLocale, useT } from "@/i18n/client";
import { format } from "@/i18n/format";

/**
 * One report, with everything needed to decide it on a single screen: what
 * was said, the lobby chat it happened in, whether this player has a pattern,
 * and whether this reporter's reports usually hold up.
 */
export default function ReportCase({ reportId }: { reportId: string }) {
  const t = useT();
  const locale = useLocale();
  const { user } = useAuth();
  const { toast } = useNotifications();
  const data = useAdminData();
  const { reports, players, lobbies, sanctions, claimReport, dismissReport } =
    data;

  const [modal, setModal] = useState<"dismiss" | "sanction" | null>(null);
  const [alsoClose, setAlsoClose] = useState<string[]>([]);

  const report = reports.find((r) => r.id === reportId);
  if (!report) notFound();

  const target = players.find((p) => p.id === report.targetId);
  const reporter = players.find((p) => p.id === report.reporterId);
  const lobby = lobbies.find((l) => l.id === report.lobbyId);
  const status = reportStatusMeta[report.status];
  const unresolved = isUnresolved(report);
  const claimedByOther =
    report.status === "in_review" && report.assignedTo && report.assignedTo !== user?.id;

  const otherReports = target
    ? reportsAgainst(target.id, reports).filter((r) => r.id !== report.id)
    : [];
  const targetSanctions = target ? sanctionsFor(target.id, sanctions) : [];
  const credibility = reporter
    ? reporterCredibility(reporter.id, reports)
    : undefined;
  const linkedSanction = sanctions.find(
    (s) => s.id === report.resolution?.sanctionId
  );

  function toggleAlsoClose(id: string) {
    setAlsoClose((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleClaim() {
    const failure = await claimReport(report!.id);
    if (failure) return toast({ tone: "danger", title: t.admin.claimFailed, body: failure });
    toast({
      tone: "info",
      title: t.admin.caseClaimed,
      body: t.admin.otherAdminsSeeOnIt,
    });
  }

  async function handleDismiss(note: string) {
    const failure = await dismissReport(report!.id, note);
    if (failure) return toast({ tone: "danger", title: t.admin.dismissFailed, body: failure });
    setModal(null);
    toast({
      tone: "info",
      title: t.admin.reportDismissed,
      body: t.admin.noActionTaken,
    });
  }

  return (
    <>
      <AdminPageHeader
        back={{ label: t.admin.allReports, href: "/admin/reports" }}
        title={reportReasonLabel(t, report.reason)}
        meta={
          <>
            <AdminBadge tone={status.tone}>{t.admin[status.labelKey]}</AdminBadge>
            {reasonSeverity(report.reason) === "high" && (
              <AdminBadge tone="danger">{t.admin.highSeverity}</AdminBadge>
            )}
            <span className="text-[11px] text-text-muted">
              {format(t.admin.filedFrom, {
                id: report.id,
                when: formatAgo(t, report.createdAt),
                source: t.admin[reportSourceKeys[report.source]].toLowerCase(),
              })}
              {report.assignedTo && unresolved && (
                <>
                  {format(t.admin.claimedBy, {
                    admin: adminName(report.assignedTo),
                  })}
                </>
              )}
            </span>
          </>
        }
        actions={
          unresolved && (
            <>
              {report.status === "pending" && (
                <button type="button" onClick={handleClaim} className={adminButton.secondary}>
                  {t.admin.claimCase}
                </button>
              )}
              <button
                type="button"
                onClick={() => setModal("dismiss")}
                className={adminButton.secondary}
              >
                {t.admin.dismiss}
              </button>
              <button
                type="button"
                onClick={() => setModal("sanction")}
                className={adminButton.primary}
                disabled={!target}
              >
                {t.admin.takeAction}
              </button>
            </>
          )
        }
      />

      {claimedByOther && (
        <p className="rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-xs text-warning">
          {format(t.admin.claimedByOther, {
            admin: adminName(report.assignedTo),
          })}
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="flex min-w-0 flex-col gap-4">
          <AdminCard title={t.admin.whatReporterSaid}>
            <p className="text-sm leading-relaxed text-text-subtle">
              &ldquo;{report.details}&rdquo;
            </p>
            {report.evidenceFileName ? (
              <EvidenceFile reportId={report.id} fileName={report.evidenceFileName} />
            ) : (
              <p className="text-[11px] text-text-muted">{t.admin.noEvidence}</p>
            )}
          </AdminCard>

          {lobby && (
            <AdminCard
              title={t.admin.lobbyChat}
              action={
                <Link
                  href={`/admin/lobbies/${lobby.id}`}
                  className="flex items-center gap-2 text-xs font-semibold text-brand transition-opacity hover:opacity-80"
                >
                  {lobby.name}
                  <AdminBadge tone={lobbyStatusMeta[lobby.status].tone}>
                    {t.admin[lobbyStatusMeta[lobby.status].labelKey]}
                  </AdminBadge>
                </Link>
              }
            >
              {lobby.messages.length === 0 ? (
                <p className="text-xs text-text-muted">{t.admin.noMessagesInLobby}</p>
              ) : (
                <>
                  <ol className="flex flex-col gap-1.5">
                    {lobby.messages.map((message) => {
                      if (message.isSystem) {
                        return (
                          <li
                            key={message.id}
                            className="py-0.5 text-center text-[11px] text-text-muted"
                          >
                            {systemMessageText(t, message)} · {message.sentAt}
                          </li>
                        );
                      }
                      const byTarget = message.authorId === report.targetId;
                      return (
                        <li
                          key={message.id}
                          className={`flex gap-2.5 rounded-lg border-l-2 px-3 py-2 ${
                            byTarget
                              ? "border-danger bg-danger/[0.07]"
                              : "border-transparent"
                          }`}
                        >
                          {!message.isSystem && <Avatar src={message.avatar ?? ""} name={message.authorName} size="sm" />}
                          <div className="flex min-w-0 flex-col gap-0.5">
                            <span className="text-[11px] font-bold text-white">
                              {message.authorName}
                              <span className="ml-2 font-normal text-text-muted">
                                {message.sentAt}
                              </span>
                            </span>
                            <span className="text-xs text-text-subtle">{message.body}</span>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                  {target && (
                    <p className="text-[11px] text-text-muted">
                      {format(t.admin.messagesHighlighted, {
                        name: target.username,
                      })}
                    </p>
                  )}
                </>
              )}
            </AdminCard>
          )}

          <AdminCard
            title={format(t.admin.otherReportsAgainst, {
              name: target?.username ?? t.admin.thisPlayer,
            })}
          >
            {otherReports.length === 0 ? (
              <p className="text-xs text-text-muted">
                {t.admin.onlyReport}
              </p>
            ) : (
              <>
                <ul className="flex flex-col divide-y divide-border-subtle">
                  {otherReports.map((other) => {
                    const otherStatus = reportStatusMeta[other.status];
                    const otherReporter = players.find((p) => p.id === other.reporterId);
                    const selectable = unresolved && isUnresolved(other);
                    return (
                      <li key={other.id} className="flex items-center gap-3 py-2.5">
                        {selectable && (
                          <input
                            type="checkbox"
                            checked={alsoClose.includes(other.id)}
                            onChange={() => toggleAlsoClose(other.id)}
                            aria-label={format(t.admin.includeInDecision, { report: other.id })}
                            className="size-4 accent-brand"
                          />
                        )}
                        <Link
                          href={`/admin/reports/${other.id}`}
                          className="flex min-w-0 flex-1 flex-col gap-0.5 hover:opacity-80"
                        >
                          <span className="truncate text-xs font-bold text-white">
                            {reportReasonLabel(t, other.reason)}
                          </span>
                          <span className="truncate text-[11px] text-text-muted">
                            {format(t.admin.byName, {
                              name: otherReporter?.username ?? "",
                            })}{" "}
                            · {formatAgo(t, other.createdAt)}
                          </span>
                        </Link>
                        <AdminBadge tone={otherStatus.tone}>
                          {t.admin[otherStatus.labelKey]}
                        </AdminBadge>
                      </li>
                    );
                  })}
                </ul>
                {unresolved && otherReports.some(isUnresolved) && (
                  <p className="text-[11px] text-text-muted">
                    {t.admin.tickToClose}
                  </p>
                )}
              </>
            )}
          </AdminCard>

          {target && <LowRatingsCard playerId={target.id} name={target.username} />}
        </div>

        <div className="flex flex-col gap-4">
          {target && (
            <AdminCard title={t.admin.reportedPlayer}>
              <div className="flex items-center gap-3">
                <Avatar src={target.avatar} name={target.username} size="lg" />
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="truncate text-sm font-bold text-white">
                    {target.username}
                  </span>
                  <AdminBadge tone={accountStatusMeta[accountStatus(target.id, sanctions)].tone}>
                    {t.admin[accountStatusMeta[accountStatus(target.id, sanctions)].labelKey]}
                  </AdminBadge>
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-3 border-t border-border-subtle pt-3 text-xs">
                <div className="flex flex-col gap-0.5">
                  <dt className="text-[10px] uppercase tracking-wide text-text-muted">{t.admin.reputation}</dt>
                  <dd className="font-bold text-white">
                    {target.reputation?.toFixed(1) ?? t.time.none}
                    <span className="font-normal text-text-muted">
                      {format(t.admin.reviewsCount, { count: target.reviewCount })}
                    </span>
                  </dd>
                </div>
                <div className="flex flex-col gap-0.5">
                  <dt className="text-[10px] uppercase tracking-wide text-text-muted">{t.admin.joined}</dt>
                  <dd className="font-bold text-white">{formatDate(locale, target.joinedAt)}</dd>
                </div>
              </dl>

              <div className="flex flex-col gap-2 border-t border-border-subtle pt-3">
                <span className="text-[10px] uppercase tracking-wide text-text-muted">
                  {t.admin.sanctionHistory}
                </span>
                {targetSanctions.length === 0 ? (
                  <span className="text-xs text-text-muted">{t.admin.none}</span>
                ) : (
                  <ul className="flex flex-col gap-1.5">
                    {targetSanctions.map((sanction) => (
                      <li key={sanction.id} className="flex items-baseline justify-between gap-2 text-xs">
                        <span className={sanction.liftedAt ? "text-text-muted line-through" : "text-text-subtle"}>
                          {describeSanction(t, sanction)}
                        </span>
                        <span className="text-[11px] text-text-muted">
                          {formatAgo(t, sanction.issuedAt)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <Link href={`/admin/players/${target.id}`} className={adminButton.secondary}>
                {t.admin.openPlayerRecord}
              </Link>
            </AdminCard>
          )}

          {reporter && credibility && (
            <AdminCard title={t.admin.reporter}>
              <div className="flex items-center gap-3">
                <Avatar src={reporter.avatar} name={reporter.username} />
                <Link
                  href={`/admin/players/${reporter.id}`}
                  className="truncate text-xs font-bold text-white hover:text-brand"
                >
                  {reporter.username}
                </Link>
              </div>
              <dl className="grid grid-cols-3 gap-2 text-center">
                {[
                  { label: t.admin.filed, value: credibility.filed },
                  { label: t.admin.actioned, value: credibility.upheld },
                  { label: t.admin.dismissed, value: credibility.dismissed },
                ].map((stat) => (
                  <div key={stat.label} className="flex flex-col rounded-lg bg-bg-page py-2">
                    <dd className="text-sm font-bold text-white">{stat.value}</dd>
                    <dt className="text-[10px] text-text-muted">{stat.label}</dt>
                  </div>
                ))}
              </dl>
              {credibility.flagged && (
                <p className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-[11px] leading-relaxed text-warning">
                  {t.admin.mostDismissed}
                </p>
              )}
            </AdminCard>
          )}

          {report.resolution && (
            <AdminCard title={t.admin.decision}>
              <div className="flex flex-col gap-1">
                <span className="text-sm font-bold text-white">
                  {report.resolution.outcome === "rejected"
                    ? t.admin.dismissedNoAction
                    : linkedSanction
                      ? describeSanction(t, linkedSanction)
                      : t.admin.sanctionIssued}
                </span>
                <span className="text-[11px] text-text-muted">
                  {adminName(report.resolution.resolvedBy)} ·{" "}
                  {formatDateTime(locale, report.resolution.resolvedAt)}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-text-subtle">
                {report.resolution.note}
              </p>
            </AdminCard>
          )}
        </div>
      </div>

      {modal === "dismiss" && (
        <ReasonModal
          title={t.admin.dismissReport}
          description={t.admin.dismissBody}
          label={t.admin.whyNoAction}
          placeholder={t.admin.dismissPlaceholder}
          confirmLabel={t.admin.dismissReport}
          onConfirm={handleDismiss}
          onClose={() => setModal(null)}
        />
      )}

      {modal === "sanction" && target && (
        <SanctionModal
          player={target}
          reportIds={[report.id, ...alsoClose]}
          defaultReason={report.reason}
          onClose={() => setModal(null)}
          onIssued={() => setAlsoClose([])}
        />
      )}
    </>
  );
}
