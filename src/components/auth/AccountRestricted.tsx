"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AuthShell from "./AuthShell";
import UserAvatar from "@/components/UserAvatar";
import { loginPanel } from "@/data/auth";
import {
  RESTRICTION_NOTICE_KEY,
  type RestrictionNotice,
} from "@/data/account-restriction";
import { formatAgo, formatDateTime } from "@/lib/admin";
import { reportReasonLabel } from "@/data/lfg-lobby";
import { createClient } from "@/lib/supabase/client";
import { signOutIfSuspended } from "@/lib/suspension";
import { useLocale, useT } from "@/i18n/client";

const secondaryButton =
  "flex h-11 items-center justify-center rounded-lg border border-border-strong text-sm font-semibold text-text-subtle transition-colors hover:border-white/30 hover:text-white";

export default function AccountRestricted() {
  const t = useT();
  const locale = useLocale();
  // undefined = not read yet, null = nothing stored.
  const [notice, setNotice] = useState<RestrictionNotice | null | undefined>();

  useEffect(() => {
    let cancelled = false;
    const read = (): RestrictionNotice | null => {
      try {
        const raw = window.sessionStorage.getItem(RESTRICTION_NOTICE_KEY);
        return raw ? (JSON.parse(raw) as RestrictionNotice) : null;
      } catch {
        return null;
      }
    };
    // Sent here (proxy.ts, SuspensionWatcher) with a session that was open
    // when the suspension began: end that session and read the notice. Always,
    // even when this tab kept a notice from an earlier suspension: skipping it
    // then left the session open, bouncing the player here on every page.
    void (async () => {
      await signOutIfSuspended(createClient()).catch(() => false);
      const stored = read();
      if (!cancelled) setNotice(stored);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (notice === undefined) return <div className="min-h-screen" />;

  if (!notice) {
    return (
      <AuthShell
        panel={loginPanel}
        title={t.restricted.missingTitle}
        subtitle={t.restricted.missingSubtitle}
        panelVariant="solo"
      >
        <Link href="/login" className={secondaryButton}>
          {t.restricted.goToLogIn}
        </Link>
      </AuthShell>
    );
  }

  const details = [
    { label: t.restricted.ruleBroken, value: reportReasonLabel(t, notice.reason) },
    {
      label: t.restricted.started,
      value: formatDateTime(locale, notice.issuedAt),
    },
    ...(notice.expiresAt
      ? [
          {
            label: t.restricted.ends,
            value: `${formatDateTime(locale, notice.expiresAt)} (${formatAgo(t, notice.expiresAt)})`,
          },
        ]
      : []),
  ];

  return (
    <AuthShell
      panel={loginPanel}
      title={t.restricted.suspendedTitle}
      subtitle={t.restricted.suspendedSubtitle}
      panelVariant="solo"
    >
      <div className="flex items-center gap-3 rounded-xl border border-border-default bg-bg-page px-3 py-2.5">
        <UserAvatar
          src={notice.avatar}
          name={notice.username}
          className="size-9 shrink-0 grayscale"
        />
        <span className="flex-1 truncate text-sm font-bold text-white">
          {notice.username}
        </span>
        <span
          className="rounded-full border border-warning/30 bg-warning/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-warning"
        >
          {t.restricted.suspendedBadge}
        </span>
      </div>

      <dl className="flex flex-col gap-2.5 text-xs">
        {details.map((row) => (
          <div key={row.label} className="flex justify-between gap-4">
            <dt className="shrink-0 text-text-muted">{row.label}</dt>
            <dd className="text-right font-semibold text-white">{row.value}</dd>
          </div>
        ))}
      </dl>

      <ul className="flex flex-col gap-1.5 border-t border-border-subtle pt-4 text-xs leading-relaxed text-text-muted">
        <li>{t.restricted.effectNoAccess}</li>
        <li>{t.restricted.effectKept}</li>
        <li className="text-text-subtle">{t.restricted.next}</li>
      </ul>

      <Link href="/login" className={secondaryButton}>
        {t.restricted.otherAccount}
      </Link>
    </AuthShell>
  );
}
