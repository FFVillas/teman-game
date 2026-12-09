import type { Metadata } from "next";
import PlayerDirectory from "@/components/admin/PlayerDirectory";
import { getDictionary } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return {
    title: t.meta.adminPlayersTitle,
  };
}

export default function AdminPlayersPage() {
  return <PlayerDirectory />;
}
