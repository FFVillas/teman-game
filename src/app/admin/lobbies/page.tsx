import type { Metadata } from "next";
import LobbyDirectory from "@/components/admin/LobbyDirectory";
import { getDictionary } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return {
    title: t.meta.adminLobbiesTitle,
  };
}

export default function AdminLobbiesPage() {
  return <LobbyDirectory />;
}
