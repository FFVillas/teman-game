import type { Metadata } from "next";
import AuthShell from "@/components/auth/AuthShell";
import { getDictionary } from "@/i18n/server";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";
import { loginPanel } from "@/data/auth";

export const metadata: Metadata = {
  title: "Forgot password — TemanGame",
};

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
