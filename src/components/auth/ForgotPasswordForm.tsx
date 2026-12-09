"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import AuthField from "./AuthField";
import { createClient } from "@/lib/supabase/client";
import { useT } from "@/i18n/client";
import { formatNodes } from "@/i18n/nodes";

/**
 * Step one of a password reset: Supabase emails a link to /reset-password.
 * The answer is the same whether or not the address has an account, so the
 * form can't be used to find out who is registered.
 */
export default function ForgotPasswordForm() {
  const t = useT();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const address = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(address)) {
      setError(t.auth.forgot.emailHint);
      return;
    }
    setError(null);
    setSending(true);
    const { error: failure } = await createClient().auth.resetPasswordForEmail(address, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setSending(false);
    // Too many requests is the one failure worth telling apart.
    if (failure && failure.status === 429) {
      setError(t.auth.forgot.tooManyRequests);
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <div className="flex flex-col gap-4">
        <p className="rounded-lg border border-border-strong bg-white/[0.03] px-4 py-3 text-sm text-text-subtle">
          {formatNodes(t.auth.forgot.sentNotice, {
            email: (
              <span className="font-semibold text-white">{email.trim()}</span>
            ),
          })}
        </p>
        <Link
          href="/login"
          className="flex h-11 items-center justify-center rounded-lg border border-border-strong text-sm font-semibold text-text-subtle transition-colors hover:text-white"
        >
          {t.auth.forgot.backToLogin}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <AuthField
        label={t.auth.email}
        type="email"
        value={email}
        onChange={setEmail}
        placeholder={t.auth.emailPlaceholder}
        autoComplete="email"
        error={error ?? undefined}
      />
      <button
        type="submit"
        disabled={sending}
        className="mt-1 flex h-11 items-center justify-center rounded-lg bg-brand text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {sending ? t.auth.forgot.submitting : t.auth.forgot.submit}
      </button>
      <p className="text-center text-[13px] text-text-muted">
        {t.auth.forgot.remembered}{" "}
        <Link href="/login" className="font-semibold text-brand hover:opacity-80">
          {t.nav.logIn}
        </Link>
      </p>
    </form>
  );
}
