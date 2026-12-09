import type { Dictionary } from "@/i18n/dictionaries/en";
import type {
  AccountStatus,
  AdminActionType,
  AdminLobbyStatus,
  ReportSource,
  ReportStatus,
} from "./admin-moderation";

type AdminKey = keyof Dictionary["admin"];

export interface AdminNavItem {
  labelKey: AdminKey;
  href: string;
  icon: string;
  /** Shows the unresolved report count next to the label. */
  badge?: "openReports";
}

export const adminNavItems: AdminNavItem[] = [
  { labelKey: "overview", href: "/admin", icon: "/icons/admin-overview.svg" },
  {
    labelKey: "reports",
    href: "/admin/reports",
    icon: "/icons/admin-reports.svg",
    badge: "openReports",
  },
  { labelKey: "players", href: "/admin/players", icon: "/icons/admin-players.svg" },
  { labelKey: "lobbies", href: "/admin/lobbies", icon: "/icons/admin-lobbies.svg" },
  { labelKey: "auditLog", href: "/admin/audit-log", icon: "/icons/admin-audit.svg" },
];

/** Badge tone → utility classes. Colours come from theme tokens. */
export type AdminTone = "brand" | "success" | "warning" | "danger" | "muted";

export const adminToneClasses: Record<AdminTone, string> = {
  brand: "border-brand/30 bg-brand/10 text-brand",
  success: "border-success/30 bg-success/10 text-success",
  warning: "border-warning/30 bg-warning/10 text-warning",
  danger: "border-danger/30 bg-danger/10 text-danger",
  muted: "border-border-strong bg-white/5 text-text-muted",
};

/**
 * A status is a stored code; these give it a tone and the dictionary key for
 * its word, so the words are chosen where the reader's language is known.
 */
export const reportStatusMeta: Record<
  ReportStatus,
  { labelKey: AdminKey; tone: AdminTone }
> = {
  pending: { labelKey: "statusPending", tone: "brand" },
  in_review: { labelKey: "statusInReview", tone: "warning" },
  resolved: { labelKey: "statusActioned", tone: "success" },
  rejected: { labelKey: "statusRejected", tone: "muted" },
};

export const accountStatusMeta: Record<
  AccountStatus,
  { labelKey: AdminKey; tone: AdminTone }
> = {
  active: { labelKey: "accountActive", tone: "success" },
  warned: { labelKey: "accountWarned", tone: "warning" },
  suspended: { labelKey: "accountSuspended", tone: "danger" },
};

export const lobbyStatusMeta: Record<
  AdminLobbyStatus,
  { labelKey: AdminKey; tone: AdminTone }
> = {
  forming: { labelKey: "lobbyForming", tone: "brand" },
  live: { labelKey: "lobbyLive", tone: "success" },
  completed: { labelKey: "lobbyCompleted", tone: "muted" },
  closed: { labelKey: "lobbyClosedByAdmin", tone: "danger" },
};

export const reportSourceKeys: Record<ReportSource, AdminKey> = {
  lobby: "sourceLobby",
  profile: "sourceProfile",
  match: "sourceMatch",
};

export const adminActionKeys: Record<AdminActionType, AdminKey> = {
  report_claimed: "actionClaimed",
  report_dismissed: "actionDismissed",
  sanction_issued: "actionSanctionIssued",
  sanction_lifted: "actionSanctionLifted",
  lobby_closed: "actionLobbyClosed",
  member_removed: "actionMemberRemoved",
};

/**
 * The whole activity-feed sentence, not a verb to glue between two names:
 * `{admin}` and `{target}` move with the language, a joined verb cannot.
 */
export const adminActionSentenceKeys: Record<AdminActionType, AdminKey> = {
  report_claimed: "feedClaimed",
  report_dismissed: "feedDismissed",
  sanction_issued: "feedSanctioned",
  sanction_lifted: "feedLifted",
  lobby_closed: "feedClosed",
  member_removed: "feedRemoved",
};
