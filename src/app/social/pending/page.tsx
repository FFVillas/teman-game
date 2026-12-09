import type { Metadata } from "next";
import PendingRequestsPanel from "@/components/social/PendingRequestsPanel";
import { getDictionary } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return {
    title: t.meta.socialPendingTitle,
    description: t.meta.socialPendingDesc,
  };
}

export default function PendingRequestsPage() {
  return <PendingRequestsPanel />;
}
