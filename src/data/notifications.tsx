/**
 * Notifications — things that happened to you while you weren't looking.
 *
 * Distinct from toasts: a toast confirms something *you just did* and then
 * disappears. A notification is an incoming event you may need to come back
 * to, so it lives on `/notifications` until you read it.
 *
 * Covers requirement 5 in §3.2.4 of the proposal ("Sistem Notifikasi
 * Real-time" — notify the user when a join invitation arrives). Real delivery
 * is Firebase Cloud Messaging through a service worker; this is the UI seam
 * that will sit in front of it.
 */

import type { ReactNode } from "react";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { formatNodes } from "@/i18n/nodes";
import { fallbackActor, titleKeys } from "@/lib/notification-text";
import { gameBySlug } from "@/data/games";
import { navLinkFor } from "@/data/nav-links";

export type NotificationKind =
  | "lobby_invite"
  | "join_request"
  | "application_accepted"
  | "application_declined"
  | "lobby_started"
  | "rating_due"
  | "friend_request"
  | "review_received"
  | "removed_from_lobby";

/**
 * The values the sentence for this kind needs, written by the database
 * triggers (`20261209000000_notification_params.sql`). The sentence itself
 * lives in the dictionary, so it is composed where the reader's language is
 * known — see `notificationTitle` below.
 */
export interface NotificationParams {
  lobby?: string;
  actor?: string;
  role?: string;
  rank?: string;
  message?: string;
  game?: string;
  mode?: string;
}

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  /**
   * The English sentence the trigger stored. A fallback only: rows written
   * before 20261209000000 have no `params`, and this is all they have.
   */
  title: string;
  body: string;
  params: NotificationParams;
  /** Who triggered it, when there is a person behind it. */
  actorName?: string;
  actorAvatar?: string;
  /** Where clicking the notification should take you. */
  href?: string;
  /**
   * When it arrived, as stored. Not "3h ago": this is read on the server and
   * in `src/lib`, where the reader's language is unknown — `formatAgo` turns
   * it into words in the component that draws the row.
   */
  createdAt: string;
  read: boolean;
  /** Set once the user accepts or declines an actionable notification. */
  resolution?: "accepted" | "declined";
  /**
   * The row this notification is about: the application for a join request,
   * the invite for a lobby invite. Accept and Decline use it to answer the
   * real row.
   */
  refId?: string;
}

/**
 * Kinds the user can act on straight from the list. Friend requests are
 * deliberately excluded — they already have accept/decline on
 * /social/pending, so the notification just links there instead of
 * duplicating the action in two places.
 */
export const actionableKinds: NotificationKind[] = [
  "join_request",
  "lobby_invite",
];

export function isActionable(notification: AppNotification): boolean {
  return (
    actionableKinds.includes(notification.kind) && !notification.resolution
  );
}

/**
 * The game a notification is about, for its logo in the list. Read from the
 * link (`/lfg/<slug>/...`) rather than stored, so every lobby notification has
 * it without a new column. Undefined for anything not tied to a game.
 */
export function gameOfNotification(
  notification: AppNotification,
): { name: string; icon: string } | undefined {
  const slug = notification.href?.match(/^\/lfg\/([^/?#]+)/)?.[1];
  if (!slug) return undefined;
  const game = gameBySlug(slug);
  const icon = navLinkFor(slug)?.icon;
  return game && icon ? { name: game.name, icon } : undefined;
}

/** Icon + accent per kind, so the list is scannable without reading it. */
export const notificationStyles: Record<
  NotificationKind,
  { icon: string; tone: "brand" | "success" | "star" | "danger" }
> = {
  lobby_invite: { icon: "/icons/feature-matchmaking.svg", tone: "brand" },
  join_request: { icon: "/icons/people.svg", tone: "brand" },
  application_accepted: { icon: "/icons/feature-verified.svg", tone: "success" },
  application_declined: { icon: "/icons/feature-verified.svg", tone: "danger" },
  lobby_started: { icon: "/icons/lfg-play.svg", tone: "success" },
  rating_due: { icon: "/icons/player-star-full.svg", tone: "star" },
  friend_request: { icon: "/icons/player-add-friend.svg", tone: "brand" },
  review_received: { icon: "/icons/player-star-full.svg", tone: "star" },
  removed_from_lobby: { icon: "/icons/lobby-close.svg", tone: "danger" },
};

/**
 * The title as nodes, with the lobby's and the person's name a step heavier.
 *
 * This replaces a regular expression that pulled the lobby's name back out of
 * the English sentence the trigger had stored. A placeholder moves with the
 * language and a pattern cannot, so the names come from `params` now and the
 * dictionary decides where in the sentence they sit. Rows written before
 * `20261209000000_notification_params.sql` have no params: those fall back to
 * the stored English title, unemphasised.
 */
export function notificationTitle(
  t: Dictionary,
  notification: AppNotification,
): ReactNode {
  const template = titleKeys[notification.kind];
  const { lobby, actor } = notification.params;
  if (!template || (!lobby && !actor)) return notification.title;

  const bold = (text: string) => (
    <span className="font-medium text-white">{text}</span>
  );
  return formatNodes(t.notifications[template], {
    lobby: lobby ? bold(lobby) : t.notifications.thisLobby,
    actor: actor ? bold(actor) : t.notifications[fallbackActor[notification.kind] ?? "someone"],
  });
}

export {
  notificationBody,
  notificationTitleText,
} from "@/lib/notification-text";
