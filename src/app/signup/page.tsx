import type { Metadata } from "next";
import { Suspense } from "react";
import AuthShell from "@/components/auth/AuthShell";
import { getDictionary } from "@/i18n/server";
import SignupForm from "@/components/auth/SignupForm";
import { signupPanel } from "@/data/auth";

export const metadata: Metadata = {
  title: "Sign up — TemanGame",
  description:
    "Create a TemanGame account to build teams by rank, role, and playstyle, and play with teammates whose behavior record you can see up front.",
};

export default async function SignupPage() {
  const t = await getDictionary();

  return (
    <AuthShell
      panel={signupPanel}
      title={t.auth.signup.title}
      subtitle={t.auth.signup.subtitle}
      panelVariant="glass-left"
    >
      {/* SignupForm reads ?next= via useSearchParams, which needs a boundary
          for the page to stay statically prerendered. */}
      <Suspense fallback={<div className="h-[420px]" />}>
        <SignupForm />
      </Suspense>
    </AuthShell>
  );
}
