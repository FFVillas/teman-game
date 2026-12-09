import type { Metadata } from "next";
import SocialBlockedPanel from "@/components/social/SocialBlockedPanel";
import { getDictionary } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return {
    title: t.meta.socialBlockedTitle,
    description: t.meta.socialBlockedDesc,
  };
}

export default function SocialBlockedPage() {
  return <SocialBlockedPanel />;
}
