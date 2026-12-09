import type { Metadata } from "next";
import DiscoverPlayersPanel from "@/components/social/DiscoverPlayersPanel";
import { getDictionary } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return {
    title: t.meta.socialDiscoverTitle,
    description: t.meta.socialDiscoverDesc,
  };
}

export default function DiscoverPlayersPage() {
  return <DiscoverPlayersPanel />;
}
