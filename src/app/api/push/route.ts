import { NextResponse, type NextRequest } from "next/server";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { createClient } from "@supabase/supabase-js";
import type { NotificationKind, NotificationParams } from "@/data/notifications";
import { defaultLocale, type Locale } from "@/i18n/config";
import { dictionaryFor } from "@/i18n/server";
import { notificationBody, notificationTitleText } from "@/lib/notification-text";

/**
 * Sends one notification to a player's devices through Firebase Cloud
 * Messaging. Called only by the database, through pg_net, with the shared
 * secret in `x-push-secret` (anyone else gets a 401):
 *   - `notifications_send_push` for every new bell notification
 *     (20261119000000_push_notifications.sql);
 *   - `direct_messages_push` and `lobby_messages_push` for chat, with a
 *     per-conversation cooldown (20261119000100_chat_push.sql).
 *
 * Server-only settings (Vercel → Settings → Environment Variables, and
 * .env.local to run it locally):
 *   FIREBASE_SERVICE_ACCOUNT  the service account JSON from Firebase, on one line
 *   PUSH_WEBHOOK_SECRET       the same random string as in Supabase Vault
 */

export const runtime = "nodejs";

interface PushRequest {
  id: string;
  kind: string;
  /** The English the trigger stored; used only when `params` is empty. */
  title: string;
  body?: string | null;
  /** Values for the sentence, for a notification written after 20261209000000. */
  params?: NotificationParams | null;
  href: string;
  /** One per conversation for chat pushes, so a new one replaces the last. */
  tag?: string | null;
  /**
   * A bell notification arrives as one group per language, because the words
   * are chosen here rather than on the screen that receives them. Chat pushes
   * still send a flat `tokens` list: their title is a person's or a lobby's
   * name and their body is what someone typed, so there is nothing to
   * translate.
   */
  groups?: { locale: Locale; tokens: string[] }[];
  tokens?: string[];
}

// FCM answers these for a token that will never work again.
const DEAD_TOKEN_CODES = new Set([
  "messaging/registration-token-not-registered",
  "messaging/invalid-registration-token",
  "messaging/invalid-argument",
]);

function firebaseApp(): App | null {
  const existing = getApps()[0];
  if (existing) return existing;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) return null;
  return initializeApp({ credential: cert(JSON.parse(raw)) });
}

export async function POST(request: NextRequest) {
  const secret = process.env.PUSH_WEBHOOK_SECRET;
  if (!secret || request.headers.get("x-push-secret") !== secret) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const app = firebaseApp();
  if (!app) {
    return NextResponse.json({ error: "push_not_configured" }, { status: 503 });
  }

  const push = (await request.json()) as PushRequest;
  const groups =
    push.groups && push.groups.length > 0
      ? push.groups
      : [{ locale: defaultLocale, tokens: push.tokens ?? [] }];
  if (groups.every((group) => group.tokens.length === 0)) {
    return NextResponse.json({ sent: 0, failed: 0 });
  }

  const dead: string[] = [];
  let sent = 0;
  let failed = 0;

  for (const group of groups) {
    if (group.tokens.length === 0) continue;
    const tokens = group.tokens.slice(0, 500);
    // The same words the bell shows, composed here because the device this
    // reaches may have the app closed. `notification-text.ts` holds the one
    // copy of that logic.
    const t = dictionaryFor(group.locale) ?? dictionaryFor(defaultLocale);
    const params = push.params ?? {};
    const kind = push.kind as NotificationKind;
    const title = notificationTitleText(t, kind, params, push.title);
    const body =
      notificationBody(t, { kind, params, body: push.body ?? "" }) ||
      push.body ||
      "";

    // Data only: the service worker (public/sw.js) draws the notification
    // itself, so it looks the same in every browser and opens the right page.
    const result = await getMessaging(app).sendEachForMulticast({
      tokens,
      data: {
        id: push.id,
        kind: push.kind,
        title,
        body,
        href: push.href,
        tag: push.tag ?? push.id,
      },
      webpush: {
        // Deliver now rather than when the phone next wakes on its own.
        headers: { Urgency: "high", TTL: String(60 * 60 * 24) },
      },
    });

    sent += result.successCount;
    failed += result.failureCount;
    result.responses.forEach((response, index) => {
      if (!response.success && response.error && DEAD_TOKEN_CODES.has(response.error.code)) {
        dead.push(tokens[index]);
      }
    });
  }
  if (dead.length > 0) {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      { auth: { persistSession: false } },
    );
    await supabase.rpc("forget_push_tokens", { p_secret: secret, p_tokens: dead });
  }

  return NextResponse.json({ sent, failed, forgotten: dead.length });
}
