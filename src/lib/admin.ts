import { adminActionKeys } from "@/data/admin-nav";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/format";
import {
  WARNING_WINDOW_DAYS,
  reasonSeverity,
  type AccountStatus,
  type AdminAction,
  type AdminData,
  type AdminReport,
  type Sanction,
  type SanctionType,
} from "@/data/admin-moderation";

/**
 * Derived views over the admin data. Kept as pure functions so the same rules
 * can move server-side (or into SQL views) without the UI changing.
 */

const DAY = 24 * 60 * 60 * 1000;

// Shared with the notification list — same wording everywhere.
export { formatAgo, formatElapsed } from "./relative-time";

/**
 * A date is not only words: "Okt" and "Oct" are different months to read, so
 * `Intl` needs the locale as much as the dictionary does.
 */
function localeTag(locale: Locale): string {
  return locale === "id" ? "id-ID" : "en-GB";
}

// ---------------------------------------------------------------------------
// Time
// ---------------------------------------------------------------------------

export function formatDate(locale: Locale, iso: string): string {
  return new Date(iso).toLocaleDateString(localeTag(locale), {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(locale: Locale, iso: string): string {
  return new Date(iso).toLocaleString(localeTag(locale), {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ---------------------------------------------------------------------------
// Sanctions and account status
// ---------------------------------------------------------------------------

/** An unexpired suspension that hasn't been lifted. */
export function isRestricting(sanction: Sanction, now = Date.now()): boolean {
  if (sanction.liftedAt) return false;
  if (sanction.type === "suspension" && sanction.expiresAt) {
    return new Date(sanction.expiresAt).getTime() > now;
  }
  return false;
}

export function sanctionsFor(playerId: string, sanctions: Sanction[]) {
  return sanctions
    .filter((sanction) => sanction.playerId === playerId)
    .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
}

/** The sanction currently stopping this player from using the app, if any. */
export function activeRestriction(
  playerId: string,
  sanctions: Sanction[],
  now = Date.now()
): Sanction | undefined {
  // Newest first (sanctionsFor sorts that way), so the most recent
  // suspension is the one that explains why they are locked out.
  return sanctionsFor(playerId, sanctions).find((sanction) =>
    isRestricting(sanction, now)
  );
}

/**
 * Derived rather than stored, so it can never drift from the sanction
 * history. In the database this is worth materialising on `user` for the
 * login check, but the sanctions table stays the source of truth.
 */
export function accountStatus(
  playerId: string,
  sanctions: Sanction[],
  now = Date.now()
): AccountStatus {
  const restriction = activeRestriction(playerId, sanctions, now);
  if (restriction?.type === "suspension") return "suspended";

  const recentWarning = sanctionsFor(playerId, sanctions).some(
    (sanction) =>
      sanction.type === "warning" &&
      !sanction.liftedAt &&
      now - new Date(sanction.issuedAt).getTime() < WARNING_WINDOW_DAYS * DAY
  );
  return recentWarning ? "warned" : "active";
}

/**
 * Graduated enforcement: warning → short suspension → long suspension. Only a
 * suggestion — the admin always picks, and a severe first offence can skip
 * straight to a suspension.
 */
/** Why a sanction is suggested — a code plus its count, never a sentence. */
export type SuggestionReason =
  | { kind: "suspensions"; count: number }
  | { kind: "warnings"; count: number }
  | { kind: "none" };

export function suggestedSanction(
  playerId: string,
  sanctions: Sanction[]
): { type: SanctionType; durationDays?: number; because: SuggestionReason } {
  const history = sanctionsFor(playerId, sanctions).filter((s) => !s.liftedAt);
  const suspensions = history.filter((s) => s.type === "suspension").length;
  const warnings = history.filter((s) => s.type === "warning").length;

  if (suspensions > 0) {
    return {
      type: "suspension",
      durationDays: 30,
      because: { kind: "suspensions", count: suspensions },
    };
  }
  if (warnings > 0) {
    return {
      type: "suspension",
      durationDays: 7,
      because: { kind: "warnings", count: warnings },
    };
  }
  return { type: "warning", because: { kind: "none" } };
}

export function suggestionReasonText(
  t: Dictionary,
  reason: SuggestionReason
): string {
  if (reason.kind === "none") return t.admin.becauseNone;
  if (reason.kind === "suspensions") {
    return reason.count === 1
      ? t.admin.becauseSuspensionOne
      : format(t.admin.becauseSuspensions, { count: reason.count });
  }
  return reason.count === 1
    ? t.admin.becauseWarningOne
    : format(t.admin.becauseWarnings, { count: reason.count });
}

export function describeSanction(
  t: Dictionary,
  sanction: Pick<Sanction, "type" | "durationDays">
): string {
  if (sanction.type === "suspension" && sanction.durationDays) {
    return format(t.admin.suspensionDays, { count: sanction.durationDays });
  }
  return sanction.type === "suspension"
    ? t.admin.sanctionSuspension
    : t.admin.sanctionWarning;
}

// ---------------------------------------------------------------------------
// Audit log
// ---------------------------------------------------------------------------

/**
 * The words for an audit entry's action. The `summary` column is written in
 * English by the migration's triggers (`admin_log`), so it is never shown;
 * the action's own `type` carries the meaning, and for a suspension the one
 * thing `type` loses — how many days — is read back as a numeral, not as
 * wording. Change `20261119000200_admin_moderation.sql`'s `v_summary` and
 * this has to change with it.
 */
export function auditActionText(t: Dictionary, action: AdminAction): string {
  if (action.type === "sanction_issued") {
    const days = /^(\d+)-day/.exec(action.summary)?.[1];
    if (days) return format(t.admin.suspensionDays, { count: Number(days) });
    return t.admin.sanctionWarning;
  }
  return t.admin[adminActionKeys[action.type]];
}

export function actionTarget(
  t: Dictionary,
  action: AdminAction,
  data: Pick<AdminData, "players" | "lobbies" | "reports">
): { label: string; href: string } {
  if (action.targetType === "player") {
    const player = data.players.find((p) => p.id === action.targetId);
    return {
      label: player?.username ?? action.targetId,
      href: `/admin/players/${action.targetId}`,
    };
  }
  if (action.targetType === "lobby") {
    const lobby = data.lobbies.find((l) => l.id === action.targetId);
    return {
      label: lobby?.name ?? action.targetId,
      href: `/admin/lobbies/${action.targetId}`,
    };
  }
  const report = data.reports.find((r) => r.id === action.targetId);
  const target = report
    ? data.players.find((p) => p.id === report.targetId)
    : undefined;
  return {
    label: target
      ? format(t.admin.reportOn, { name: target.username })
      : action.targetId,
    href: `/admin/reports/${action.targetId}`,
  };
}

// ---------------------------------------------------------------------------
// Reports
// ---------------------------------------------------------------------------

export function isUnresolved(report: AdminReport): boolean {
  return report.status === "pending" || report.status === "in_review";
}

export function reportsAgainst(playerId: string, reports: AdminReport[]) {
  return reports
    .filter((report) => report.targetId === playerId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function reportsFiledBy(playerId: string, reports: AdminReport[]) {
  return reports
    .filter((report) => report.reporterId === playerId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/**
 * How often this person's reports hold up. Flagged once they've had a few
 * decided and most were dismissed — a signal that the report button is being
 * used as a weapon, not a reason to ignore them.
 */
export function reporterCredibility(playerId: string, reports: AdminReport[]) {
  const filed = reportsFiledBy(playerId, reports);
  const dismissed = filed.filter((r) => r.status === "rejected").length;
  const upheld = filed.filter((r) => r.status === "resolved").length;
  const decided = dismissed + upheld;
  return {
    filed: filed.length,
    dismissed,
    upheld,
    flagged: decided >= 2 && dismissed / decided >= 0.5,
  };
}

/**
 * Queue order: unresolved first, high severity first, then oldest first — the
 * person who's waited longest gets seen next. Closed cases go newest first.
 */
export function sortReportQueue(reports: AdminReport[]): AdminReport[] {
  return [...reports].sort((a, b) => {
    const aOpen = isUnresolved(a);
    const bOpen = isUnresolved(b);
    if (aOpen !== bOpen) return aOpen ? -1 : 1;

    if (aOpen) {
      const aHigh = reasonSeverity(a.reason) === "high";
      const bHigh = reasonSeverity(b.reason) === "high";
      if (aHigh !== bHigh) return aHigh ? -1 : 1;
      return a.createdAt.localeCompare(b.createdAt);
    }
    return b.createdAt.localeCompare(a.createdAt);
  });
}
