"use client";

import { useRef, useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  locales,
  localeNames,
  localeShortNames,
  type Locale,
} from "@/i18n/config";
import { useLocale, useT } from "@/i18n/client";
import { setLocale } from "@/i18n/actions";
import { refreshPush } from "@/lib/push";
import { createClient } from "@/lib/supabase/client";

/**
 * Switches the language and remembers it on this device.
 *
 * Writes the cookie from the browser and then calls `router.refresh()`: every
 * Server Component re-renders with the new dictionary, and the page does not
 * reload, so scroll position and open state survive. The cookie is read back
 * by `src/i18n/server.ts`.
 *
 * Not `HttpOnly` on purpose — a language choice is not a secret, and the
 * browser has to be able to set it without a round trip.
 *
 * Shaped like the other anchored dropdowns in the app (`SortDropdown`,
 * `LobbyActionsMenu`): a relative wrapper, open state, and a `mousedown`
 * listener that closes it on an outside click.
 */
export default function LanguagePicker({
  variant = "compact",
}: {
  /** `compact` for the footer, `full` for the Settings row. */
  variant?: "compact" | "full";
}) {
  const router = useRouter();
  const active = useLocale();
  const t = useT();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const wrapper = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onOutside(event: MouseEvent) {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open]);

  function choose(locale: Locale) {
    setOpen(false);
    if (locale === active) return;
    startTransition(async () => {
      await setLocale(locale);
      // A push is worded on the server from the language this device
      // registered, and `router.refresh()` is a soft refresh — `PwaSetup`
      // does not remount, so re-register the token here or the next push
      // arrives in the old language.
      await refreshPush(createClient()).catch(() => {});
      router.refresh();
    });
  }

  const label = variant === "full" ? localeNames[active] : localeShortNames[active];

  return (
    <div ref={wrapper} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        disabled={pending}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t.language.pick}
        className={`flex items-center gap-2 rounded-lg border border-border-strong text-xs font-semibold text-text-subtle transition-colors hover:border-white/30 hover:text-white disabled:opacity-60 ${
          variant === "full" ? "h-10 w-full justify-between px-3.5" : "h-8 px-3"
        }`}
      >
        <span className="flex items-center gap-2">
          <GlobeIcon />
          {label}
        </span>
        <ChevronIcon open={open} />
      </button>

      {open && (
        <ul
          role="listbox"
          className={`absolute z-20 mt-1.5 min-w-[180px] overflow-hidden rounded-lg border border-border-strong bg-bg-card-alt py-1 shadow-lg ${
            variant === "full" ? "left-0 right-0 top-full" : "bottom-full left-0 mb-1.5"
          }`}
        >
          {locales.map((locale) => (
            <li key={locale}>
              <button
                type="button"
                role="option"
                aria-selected={locale === active}
                lang={locale}
                onClick={() => choose(locale)}
                className={`flex w-full items-center justify-between gap-3 px-3.5 py-2 text-left text-xs transition-colors hover:bg-white/5 ${
                  locale === active ? "font-bold text-white" : "text-text-subtle"
                }`}
              >
                {localeNames[locale]}
                {locale === active && <CheckIcon />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function GlobeIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.3" />
      <path
        d="M8 1.75c1.7 1.7 2.5 3.8 2.5 6.25S9.7 12.55 8 14.25C6.3 12.55 5.5 10.45 5.5 8S6.3 3.45 8 1.75ZM2 8h12"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="10"
      height="10"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      className={`transition-transform ${open ? "rotate-180" : ""}`}
    >
      <path
        d="M3 4.5 6 7.5 9 4.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path
        d="M2.5 6.5 5 9l4.5-6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-brand"
      />
    </svg>
  );
}
