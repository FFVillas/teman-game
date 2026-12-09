"use client";

import { useMemo, useState } from "react";
import { useAdminData } from "@/contexts/AdminDataContext";
import {
  reasonSeverity,
  reportReasonLabel,
  reportReasons,
  type ReportStatus,
} from "@/data/admin-moderation";
import { reportSourceKeys, reportStatusMeta } from "@/data/admin-nav";
import { adminName } from "@/data/admin-accounts";
import { formatAgo, isUnresolved, sortReportQueue } from "@/lib/admin";
import {
  AdminBadge,
  AdminPageHeader,
  AdminRowLink,
  AdminSearch,
  AdminTable,
  Avatar,
  EmptyRow,
  StatusTabs,
  adminFieldClass,
  adminRowClass,
} from "./AdminUi";
import { useT } from "@/i18n/client";
import { format } from "@/i18n/format";

type Tab = "unresolved" | ReportStatus | "all";

export default function ReportQueue() {
  const t = useT();
  const { reports, players, lobbies } = useAdminData();
  const [tab, setTab] = useState<Tab>("unresolved");
  const [query, setQuery] = useState("");
  const [reason, setReason] = useState("all");

  const playerById = (id: string) => players.find((p) => p.id === id);

  const count = (predicate: (status: ReportStatus) => boolean) =>
    reports.filter((report) => predicate(report.status)).length;

  const tabs: { value: Tab; label: string; count: number }[] = [
    {
      value: "unresolved",
      label: t.admin.unresolved,
      count: reports.filter(isUnresolved).length,
    },
    { value: "pending", label: t.admin.open, count: count((s) => s === "pending") },
    {
      value: "in_review",
      label: t.admin.inReview,
      count: count((s) => s === "in_review"),
    },
    {
      value: "resolved",
      label: t.admin.actioned,
      count: count((s) => s === "resolved"),
    },
    {
      value: "rejected",
      label: t.admin.dismissed,
      count: count((s) => s === "rejected"),
    },
    { value: "all", label: t.admin.all, count: reports.length },
  ];

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return sortReportQueue(
      reports.filter((report) => {
        if (tab === "unresolved" && !isUnresolved(report)) return false;
        if (tab !== "unresolved" && tab !== "all" && report.status !== tab) {
          return false;
        }
        if (reason !== "all" && report.reason !== reason) return false;
        if (!needle) return true;
        const target = players.find((p) => p.id === report.targetId);
        const reporter = players.find((p) => p.id === report.reporterId);
        return [report.id, target?.username, reporter?.username]
          .filter(Boolean)
          .some((value) => value!.toLowerCase().includes(needle));
      })
    );
  }, [reports, players, tab, reason, query]);

  // How many unresolved reports each player has, for the "+2 more" hint.
  const unresolvedByTarget = reports
    .filter(isUnresolved)
    .reduce<Record<string, number>>((acc, report) => {
      acc[report.targetId] = (acc[report.targetId] ?? 0) + 1;
      return acc;
    }, {});

  return (
    <>
      <AdminPageHeader
        title={t.admin.reports}
        description={t.admin.reportsHint}
      />

      <div className="flex flex-col gap-3">
        <StatusTabs tabs={tabs} value={tab} onChange={setTab} />
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <AdminSearch
            value={query}
            onChange={setQuery}
            placeholder={t.admin.searchReport}
          />
          <div className="relative sm:w-60">
            <select
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              aria-label={t.admin.filterByReason}
              className={`${adminFieldClass} h-8 appearance-none pr-9`}
            >
              <option value="all">{t.admin.allReasons}</option>
              {reportReasons.map((option) => (
                <option key={option.value} value={option.value}>
                  {t.lobby[option.labelKey]}
                </option>
              ))}
            </select>
            {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
            <img
              src="/icons/lfg-select-chevron.svg"
              alt=""
              className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 opacity-50"
            />
          </div>
        </div>
      </div>

      <AdminTable
        head={[
          t.admin.report,
          t.admin.reportedPlayer,
          t.admin.reporter,
          t.admin.context,
          t.admin.filed,
          t.admin.status,
        ]}
      >
        {visible.length === 0 ? (
          <EmptyRow colSpan={6} label={t.admin.noReportsMatch} />
        ) : (
          visible.map((report) => {
            const target = playerById(report.targetId);
            const reporter = playerById(report.reporterId);
            const lobby = lobbies.find((l) => l.id === report.lobbyId);
            const status = reportStatusMeta[report.status];
            const others = (unresolvedByTarget[report.targetId] ?? 0) - (isUnresolved(report) ? 1 : 0);

            return (
              <tr key={report.id} className={adminRowClass}>
                <td className="px-4 py-3">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <AdminRowLink href={`/admin/reports/${report.id}`}>
                        {reportReasonLabel(t, report.reason)}
                      </AdminRowLink>
                      {reasonSeverity(report.reason) === "high" && (
                        <AdminBadge tone="danger">{t.admin.high}</AdminBadge>
                      )}
                    </div>
                    <span className="text-[11px] text-text-muted">
                      {report.id}
                      {report.evidenceFileName && t.admin.hasEvidence}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    {target && <Avatar src={target.avatar} name={target.username} size="sm" />}
                    <div className="flex flex-col">
                      <span className="font-semibold text-text-subtle">
                        {target?.username ?? report.targetId}
                      </span>
                      {others > 0 && (
                        <span className="whitespace-nowrap text-[11px] text-warning">
                          {format(t.admin.moreOpen, { count: others })}
                        </span>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-text-muted">
                  {reporter?.username ?? report.reporterId}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-col">
                    <span className="text-text-subtle">
                      {t.admin[reportSourceKeys[report.source]]}
                    </span>
                    {lobby && (
                      <span className="max-w-[160px] truncate text-[11px] text-text-muted">
                        {lobby.name}
                      </span>
                    )}
                  </div>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-text-muted">
                  {formatAgo(t, report.createdAt)}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-col gap-1">
                    <AdminBadge tone={status.tone}>{t.admin[status.labelKey]}</AdminBadge>
                    {report.status === "in_review" && report.assignedTo && (
                      <span className="text-[11px] text-text-muted">
                        {adminName(report.assignedTo)}
                      </span>
                    )}
                  </div>
                </td>
              </tr>
            );
          })
        )}
      </AdminTable>
    </>
  );
}
