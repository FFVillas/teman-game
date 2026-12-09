import type { Metadata } from "next";
import AuthShell from "@/components/auth/AuthShell";
import { getDictionary } from "@/i18n/server";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";
import { loginPanel } from "@/data/auth";

export const metadata: Metadata = {
  title: "Choose a new password — TemanGame",
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage() {
  const t = await getDictionary();

  return (
    <AuthShell
      panel={loginPanel}
      title={t.auth.reset.title}
      subtitle={t.auth.reset.subtitle}
      panelVariant="glass-left"
    >
      <ResetPasswordForm />
    </AuthShell>
  );
}
