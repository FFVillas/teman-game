import type { Dictionary } from "@/i18n/dictionaries/en";
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AppNotification,
  NotificationKind,
  NotificationParams,
} from "@/data/notifications";
import { notificationBody, notificationTitleText } from "@/data/notifications";
import type { Toast, ToastAction, ToastTone } from "@/contexts/NotificationContext";
import { avatarUrl } from "@/lib/avatar";

/**
 * Reads and writes `public.notifications` — the real table behind the bell
 * and `/notifications`.
 *
 * Toasts are NOT in here on purpose: a toast confirms something you just
 * did and is gone in four seconds, so storing it would be pure noise. Only
 * incoming events you may need to come back to get a row.
 */

interface NotificationRow {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string | null;
  href: string | null;
  read_at: string | null;
  resolution: "accepted" | "declined" | null;
  ref_id: string | null;
  created_at: string;
  params: NotificationParams | null;
  actor: { username: string; avatar_path: string | null } | null;
}

const COLUMNS =
  "id, kind, title, body, params, href, read_at, resolution, ref_id, created_at, actor:profiles!notifications_actor_id_fkey (username, avatar_path)";

function rowToNotification(row: NotificationRow): AppNotification {
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    body: row.body ?? "",
    params: row.params ?? {},
    actorName: row.actor?.username,
    actorAvatar: row.actor ? avatarUrl(row.actor.avatar_path) : undefined,
    href: row.href ?? undefined,
    createdAt: row.created_at,
    read: row.read_at !== null,
    resolution: row.resolution ?? undefined,
    refId: row.ref_id ?? undefined,
  };
}

/** A freshly inserted `notifications` row, as realtime delivers it. */
export interface NotificationInsert {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string | null;
  params: NotificationParams | null;
  href: string | null;
  actor_id: string | null;
  ref_id: string | null;
}

/** What the pop-up says when a notification has no body of its own, so every pop-up has a subtitle. */
const defaultBody: Partial<Record<NotificationKind, keyof Dictionary["incoming"]>> = {
  application_declined: "applicationDeclined",
  friend_request: "friendRequest",
  rating_due: "ratingDue",
  review_received: "reviewReceived",
  removed_from_lobby: "removedFromLobby",
};

/** Colour of the pop-up for each kind: good news green, bad news red, the rest blue. */
const incomingTone: Partial<Record<NotificationKind, ToastTone>> = {
  application_accepted: "success",
  lobby_started: "success",
  review_received: "success",
  removed_from_lobby: "danger",
};

/** Kinds that carry Accept / Decline buttons in the pop-up. */
const answerableKinds: readonly string[] = ["lobby_invite", "join_request", "friend_request"];

/** How long a pop-up with buttons stays up: long enough to read it and decide. */
const ACTION_TOAST_MS = 12_000;

/**
 * The pop-up for a notification that just arrived (realtime). Invites, join
 * requests and friend requests get Accept / Decline; everything else is a
 * plain pop-up that links to where the notification points.
 */
export function incomingToast(row: NotificationInsert, t: Dictionary): Omit<Toast, "id"> {
  // Buttons only when there is something to answer: an invite or request
  // needs its row id, a friend request needs to know who sent it.
  const answerable =
    answerableKinds.includes(row.kind) &&
    (row.kind === "friend_request" ? Boolean(row.actor_id) : Boolean(row.ref_id));
  const params = row.params ?? {};
  const body = notificationBody(t, {
    kind: row.kind,
    params,
    body: row.body ?? "",
  });
  return {
    tone: incomingTone[row.kind] ?? "info",
    title: notificationTitleText(t, row.kind, params, row.title),
    body: body || t.incoming[defaultBody[row.kind] ?? "openToSeeMore"],
    href: row.href ?? undefined,
    duration: answerable ? ACTION_TOAST_MS : undefined,
    action: answerable
      ? {
          kind: row.kind as ToastAction["kind"],
          notificationId: row.id,
          refId: row.ref_id ?? undefined,
          actorId: row.actor_id ?? undefined,
        }
      : undefined,
  };
}

/** Newest first — RLS already limits this to the caller's own rows. */
export async function fetchNotifications(
  supabase: SupabaseClient,
): Promise<AppNotification[]> {
  const { data, error } = await supabase
    .from("notifications")
    .select(COLUMNS)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error || !data) return [];
  return (data as unknown as NotificationRow[]).map(rowToNotification);
}

export interface NewNotification {
  kind: NotificationKind;
  title: string;
  body?: string;
  href?: string;
  /** A real profile id. Mock flows leave this out. */
  actorId?: string;
}

/**
 * Files a notification for the signed-in user — "something happened to me"
 * (e.g. you accepted an applicant into your own lobby). The insert policy
 * only allows rows addressed to yourself; to notify someone ELSE, use
 * `notifyUser` below instead.
 */
export async function insertNotification(
  supabase: SupabaseClient,
  userId: string,
  input: NewNotification,
): Promise<AppNotification | null> {
  const { data, error } = await supabase
    .from("notifications")
    .insert({
      user_id: userId,
      kind: input.kind,
      title: input.title,
      body: input.body ?? null,
      href: input.href ?? null,
      actor_id: input.actorId ?? null,
    })
    .select(COLUMNS)
    .maybeSingle();

  if (error || !data) return null;
  return rowToNotification(data as unknown as NotificationRow);
}

/**
 * Kinds `notify_user` accepts (see 20261012000000_lobby_invites.sql). Lobby
 * invites and join requests are not here on purpose: triggers write those, so
 * a player can't post one with a title and link of their choosing.
 */
export type CrossPlayerNotificationKind = "friend_request";

/**
 * Notifies a DIFFERENT player that the caller did something involving them —
 * "X sent you a friend request". A plain insert can't do this (the insert
 * policy only allows rows addressed to yourself), so this goes through the
 * `notify_user` security-definer function instead, which always records the
 * real caller as `actor_id` and is rate-limited.
 */
export async function notifyUser(
  supabase: SupabaseClient,
  targetUserId: string,
  input: {
    kind: CrossPlayerNotificationKind;
    /**
     * English, and stored as a fallback only. The reader's own language is
     * unknown here, so the sentence is composed on their screen from `params`
     * — see `notificationTitle` in `@/data/notifications`.
     */
    title: string;
    body?: string;
    href?: string;
    params?: NotificationParams;
  },
): Promise<void> {
  await supabase.rpc("notify_user", {
    p_user_id: targetUserId,
    p_kind: input.kind,
    p_title: input.title,
    p_body: input.body ?? null,
    p_href: input.href ?? null,
    p_params: input.params ?? {},
  });
}

export async function markNotificationRead(
  supabase: SupabaseClient,
  id: string,
): Promise<void> {
  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id);
}

export async function markAllNotificationsRead(
  supabase: SupabaseClient,
  userId: string,
): Promise<void> {
  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", userId)
    .is("read_at", null);
}

/** Answering an invite / join request also counts as reading it. */
export async function resolveNotification(
  supabase: SupabaseClient,
  id: string,
  resolution: "accepted" | "declined",
): Promise<void> {
  await supabase
    .from("notifications")
    .update({ resolution, read_at: new Date().toISOString() })
    .eq("id", id);
}
