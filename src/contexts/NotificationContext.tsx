"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "./AuthContext";
import { useT } from "@/i18n/client";
import { createClient } from "@/lib/supabase/client";
import type {
  AppNotification,
  NotificationKind,
  NotificationParams,
} from "@/data/notifications";
import {
  useRealtimeChanges,
  useRealtimeDeletes,
  useRealtimeInserts,
} from "@/lib/realtime";
import {
  fetchNotifications,
  incomingToast,
  insertNotification,
  type NotificationInsert,
  markAllNotificationsRead,
  markNotificationRead,
  notifyUser,
  resolveNotification,
  type CrossPlayerNotificationKind,
} from "@/lib/notifications";

export type ToastTone = "success" | "info" | "danger";

/** A pop-up that can be answered with Accept / Decline right in it. */
export interface ToastAction {
  kind: "lobby_invite" | "join_request" | "friend_request";
  /** The notification this pop-up came from, so answering can update it. */
  notificationId: string;
  /** The invite or application to answer; absent for friend requests. */
  refId?: string;
  /** Who sent it; a friend request is answered by looking their request up. */
  actorId?: string;
}

export interface Toast {
  id: string;
  tone: ToastTone;
  title: string;
  /** The subtitle. Every pop-up should have one; the card clamps it to two lines. */
  body?: string;
  /** The related page. The whole pop-up is a link to it, and closes when followed. */
  href?: string;
  /** How long it stays, in ms. Defaults to `TOAST_MS`. */
  duration?: number;
  action?: ToastAction;
}

interface NotificationContextValue {
  notifications: AppNotification[];
  unreadCount: number;
  markRead: (id: string) => void;
  markAllRead: () => void;
  /** Accept or decline an actionable notification (invite / join request). */
  resolve: (id: string, resolution: "accepted" | "declined") => void;
  /** Transient confirmation of something the user just did. */
  toast: (input: Omit<Toast, "id">) => void;
  /** An incoming event: shows a toast *and* files a row in `notifications`. */
  notify: (
    input: Omit<Toast, "id"> & {
      kind: NotificationKind;
      /** A real profile id, when there is one. */
      actorId?: string;
    }
  ) => void;
  /**
   * Notifies a DIFFERENT player (a friend request) — no local toast, since
   * the caller already shows their own confirmation. See `notifyUser` in
   * `@/lib/notifications`.
   */
  notifyPlayer: (
    targetUserId: string,
    input: {
      kind: CrossPlayerNotificationKind;
      title: string;
      body?: string;
      href?: string;
      params?: NotificationParams;
    }
  ) => void;
  dismissToast: (id: string) => void;
  toasts: Toast[];
}

const NotificationContext = createContext<NotificationContextValue | undefined>(
  undefined
);

/** Also drives the toast's countdown bar — see ToastHost. */
export const TOAST_MS = 4500;

/**
 * Two different things live here, deliberately:
 *
 * - **Toasts** are local and stay local. They confirm something you just did
 *   and vanish after a few seconds, so there's nothing worth storing —
 *   writing them to the database would add a round trip to a confirmation
 *   you're already looking at.
 * - **Notifications** are rows in `public.notifications`: incoming events you
 *   may need to come back to. They survive a reload, a new device and a
 *   different browser, and the unread count on the bell is real.
 *
 * Delivery is still "on page load". Real-time push (Firebase Cloud Messaging
 * through a service worker, per the proposal) sits on top of this table
 * later; a Supabase realtime subscription is the cheaper first step.
 */
export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user, isReady } = useAuth();
  const t = useT();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  // Staff accounts have no player notifications, and a signed-out visitor has
  // nothing to show — in both cases the list stays empty rather than querying
  // a table RLS would hand back empty anyway.
  const playerId = user?.role === "player" ? user.id : null;

  useEffect(() => {
    if (!isReady) return;
    let cancelled = false;
    // Signing out resolves to an empty list through the same path, so the
    // previous account's notifications can't linger on screen.
    const load = playerId
      ? fetchNotifications(createClient())
      : Promise.resolve<AppNotification[]>([]);

    load.then((rows) => {
      if (!cancelled) setNotifications(rows);
    });
    return () => {
      cancelled = true;
    };
  }, [isReady, playerId]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const pushToast = useCallback((input: Omit<Toast, "id">) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { ...input, id }]);
    const timer = setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
      timers.current.delete(id);
    }, input.duration ?? TOAST_MS);
    timers.current.set(id, timer);
  }, []);

  // A notification written by someone else (or by another tab) lands here
  // without a reload: the list refreshes and a pop-up tells you about it. This
  // is the only place incoming events become pop-ups.
  useRealtimeInserts<NotificationInsert & Record<string, unknown>>({
    table: "notifications",
    filter: playerId ? `user_id=eq.${playerId}` : undefined,
    enabled: Boolean(playerId),
    onInsert: (row) => {
      if (!playerId) return;
      fetchNotifications(createClient()).then((rows) => setNotifications(rows));
      pushToast(incomingToast(row, t));
    },
  });

  // A row changing later: a join request or invite answered somewhere else
  // (on the lobby page, in another tab) gets its `resolution` from the
  // database, and withdrawn requests are deleted. Re-read so the bell shows
  // "Accepted"/"Declined" instead of buttons that can only fail. Inserts
  // trigger this too; the extra read is cheap and keeps one code path.
  useRealtimeChanges({
    table: "notifications",
    filter: playerId ? `user_id=eq.${playerId}` : undefined,
    enabled: Boolean(playerId),
    onChange: () => {
      if (!playerId) return;
      fetchNotifications(createClient()).then((rows) => setNotifications(rows));
    },
  });

  // A join request withdrawn by the applicant (or one nobody can accept any
  // more) is deleted by the database. Delete events can't carry the
  // user_id filter above, so they arrive here for the whole table: drop the
  // row if it's one of ours, and the bell updates without a refresh.
  useRealtimeDeletes({
    table: "notifications",
    enabled: Boolean(playerId),
    onDelete: ({ id }) => {
      if (!id) return;
      setNotifications((prev) =>
        prev.some((n) => n.id === id) ? prev.filter((n) => n.id !== id) : prev,
      );
    },
  });

  // Clear any pending timers if the provider unmounts.
  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach((timer) => clearTimeout(timer));
      pending.clear();
    };
  }, []);

  const notify = useCallback<NotificationContextValue["notify"]>(
    ({ kind, actorId, ...toastInput }) => {
      // Signed-in players get their pop-up from the realtime insert below, the
      // same way an event from someone else does; staff have no feed, so
      // they get it directly.
      if (!playerId) {
        pushToast(toastInput);
        return;
      }

      insertNotification(createClient(), playerId, {
        kind,
        title: toastInput.title,
        body: toastInput.body,
        href: toastInput.href,
        actorId,
      }).then((saved) => {
        if (saved) setNotifications((prev) => [saved, ...prev]);
      });
    },
    [playerId, pushToast]
  );

  const notifyPlayer = useCallback<NotificationContextValue["notifyPlayer"]>(
    (targetUserId, input) => {
      if (!playerId) return;
      notifyUser(createClient(), targetUserId, input);
    },
    [playerId]
  );

  // Optimistic: these rows belong to the caller, so there's no refusal worth
  // holding the UI for. A failed write just means the next load re-reads it.
  const markRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    markNotificationRead(createClient(), id);
  }, []);

  const markAllRead = useCallback(() => {
    if (!playerId) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    markAllNotificationsRead(createClient(), playerId);
  }, [playerId]);

  const resolve = useCallback(
    (id: string, resolution: "accepted" | "declined") => {
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, resolution, read: true } : n))
      );
      resolveNotification(createClient(), id, resolution);
    },
    []
  );

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        markRead,
        markAllRead,
        resolve,
        toast: pushToast,
        notify,
        notifyPlayer,
        toasts,
        dismissToast,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error(
      "useNotifications must be used within a NotificationProvider"
    );
  }
  return context;
}
