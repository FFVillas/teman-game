import type { Metadata } from "next";
import { Suspense } from "react";
import AuthShell from "@/components/auth/AuthShell";
import { getDictionary } from "@/i18n/server";
import LoginForm from "@/components/auth/LoginForm";
import { loginPanel } from "@/data/auth";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return {
    title: t.meta.loginTitle,
    description: t.meta.loginDesc,
  };
}

export default async function LoginPage() {
  const t = await getDictionary();

  return (
    <AuthShell
      panel={loginPanel}
      title={t.auth.login.title}
      subtitle={t.auth.login.subtitle}
      panelVariant="glass-left"
    >
      {/* LoginForm reads ?next= via useSearchParams, which needs a boundary
          for the page to stay statically prerendered. */}
      <Suspense fallback={<div className="h-[320px]" />}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
