import type { Metadata } from "next";
import { Suspense } from "react";
import OnboardingFlow from "@/components/onboarding/OnboardingFlow";
import { createClient } from "@/lib/supabase/server";
import { fetchGameCatalog } from "@/lib/games";
import { getDictionary } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return {
    title: t.meta.onboardingTitle,
    description: t.meta.onboardingDesc,
  };
}

export default async function OnboardingPage() {
  // Games, ranks and roles come from the database, so the steps never offer
  // something that can't be saved.
  const catalog = await fetchGameCatalog(await createClient());

  return (
    <Suspense fallback={null}>
      <OnboardingFlow catalog={catalog} />
    </Suspense>
  );
}
