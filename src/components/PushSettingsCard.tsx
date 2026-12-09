"use client";

import { createClient } from "@/lib/supabase/client";
import { unsupportedReason, usePush } from "@/lib/push";
import { useT } from "@/i18n/client";

/**
 * The body of the "Notifications" card in Settings: push on this device.
 * Push is per device (each phone or browser asks for its own permission),
 * so the wording says "this device" throughout.
 */
export default function PushSettingsCard() {
  const t = useT();
  const { state, busy, error, turnOn, turnOff } = usePush(createClient);

  return (
    <div className="flex flex-col gap-3">
      {state === "on" && (
        <>
          <p className="flex items-center gap-2 text-xs text-success">
            <span className="size-1.5 rounded-full bg-success" />
            {t.push.onForThisDevice}
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={turnOff}
            className="flex h-10 items-center justify-center rounded-lg border border-border-strong text-xs font-semibold text-text-subtle transition-colors hover:text-white disabled:opacity-60"
          >
            {busy ? t.push.turningOff : t.push.turnOffForDevice}
          </button>
        </>
      )}

      {state === "off" && (
        <button
          type="button"
          disabled={busy}
          onClick={turnOn}
          className="flex h-10 items-center justify-center rounded-lg bg-brand text-xs font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {busy ? t.push.turningOn : t.push.turnOnForDevice}
        </button>
      )}

      {state === "denied" && (
        <p className="text-[11px] leading-relaxed text-text-muted">
          {t.push.blocked}
        </p>
      )}

      {state === "needs-install" && (
        <p className="text-[11px] leading-relaxed text-text-muted">
          {t.push.needsInstall}
        </p>
      )}

      {state === "unsupported" && (
        <p className="text-[11px] leading-relaxed text-text-muted">
          {
            {
              dev: t.push.devOnly,
              insecure: t.push.httpsNeeded,
              config: t.push.notConfigured,
              browser: t.push.unsupportedBrowser,
            }[unsupportedReason()]
          }
        </p>
      )}

      {error && <p className="text-[11px] text-danger">{t.push[error]}</p>}
    </div>
  );
}
