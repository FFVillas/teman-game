import type { Metadata } from "next";
import SocialFriendsPanel from "@/components/social/SocialFriendsPanel";
import { getDictionary } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return {
    title: t.meta.socialTitle,
    description: t.meta.socialDesc,
  };
}

export default function SocialPage() {
  return <SocialFriendsPanel />;
}
