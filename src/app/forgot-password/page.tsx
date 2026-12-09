import type { Metadata } from "next";
import AuthShell from "@/components/auth/AuthShell";
import { getDictionary } from "@/i18n/server";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";
import { loginPanel } from "@/data/auth";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return {
    title: t.meta.forgotPasswordTitle,
  };
}

export default async function ForgotPasswordPage() {
  const t = await getDictionary();

  return (
    <AuthShell
      panel={loginPanel}
      title={t.auth.forgot.title}
      subtitle={t.auth.forgot.subtitle}
      panelVariant="glass-left"
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
