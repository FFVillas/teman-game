import type { Dictionary } from "@/i18n/dictionaries/en";
import type {
  AppNotification,
  NotificationKind,
  NotificationParams,
} from "@/data/notifications";
import { format } from "@/i18n/format";

/**
 * A notification's words, with no JSX — shared by the screen (which wraps the
 * names in `formatNodes`; see `notificationTitle`) and by `/api/push`, which
 * has to produce the same sentence server-side for a device that is not open.
 * One copy of the key maps is the point: a push that reads differently from
 * the bell would be a bug.
 */

/**
 * The same sentence as plain text, for a pop-up (whose title is a string) and
 * for the push payload. `notificationTitle` is the one that bolds the names.
 */
export function notificationTitleText(
  t: Dictionary,
  kind: NotificationKind,
  params: NotificationParams,
  storedTitle: string,
): string {
  const template = titleKeys[kind];
  if (!template || (!params.lobby && !params.actor)) return storedTitle;
  return format(t.notifications[template], {
    lobby: params.lobby ?? t.notifications.thisLobby,
    actor: params.actor ?? t.notifications[fallbackActor[kind] ?? "someone"],
  });
}

export const titleKeys: Partial<Record<NotificationKind, keyof Dictionary["notifications"]>> = {
  lobby_invite: "lobbyInviteTitle",
  join_request: "joinRequestTitle",
  application_accepted: "applicationAcceptedTitle",
  application_declined: "applicationDeclinedTitle",
  lobby_started: "lobbyStartedTitle",
  removed_from_lobby: "removedTitle",
  friend_request: "friendRequestTitle",
  rating_due: "ratingDueTitle",
  review_received: "reviewReceivedTitle",
};

/** What stands in for a name the trigger could not find. */
export const fallbackActor: Partial<Record<NotificationKind, keyof Dictionary["notifications"]>> = {
  lobby_invite: "aLeader",
  application_declined: "theLeader",
};

const bodyKeys: Partial<Record<NotificationKind, keyof Dictionary["notifications"]>> = {
  application_accepted: "applicationAcceptedBody",
  lobby_started: "lobbyStartedBody",
  removed_from_lobby: "removedBody",
};

/**
 * The second line. A join request's is built from what the applicant brings
 * (role, rank, their note) and an invite's from the game and mode, so both
 * are joined by the dictionary's own separator rather than a hardcoded " · ".
 */
export function notificationBody(
  t: Dictionary,
  notification: Pick<AppNotification, "kind" | "params" | "body">,
): string {
  const p = notification.params;
  const sep = t.notifications.detailSeparator;

  if (notification.kind === "join_request") {
    const facts = [p.role, p.rank].filter(Boolean).join(sep);
    const quote = p.message
      ? format(t.notifications.quotedMessage, { message: p.message })
      : "";
    if (!facts && !quote) return notification.body;
    return [facts, quote].filter(Boolean).join(": ");
  }

  if (notification.kind === "lobby_invite" && (p.game || p.mode)) {
    return [p.game, p.mode].filter(Boolean).join(sep);
  }

  const key = bodyKeys[notification.kind];
  return key ? t.notifications[key] : notification.body;
}
