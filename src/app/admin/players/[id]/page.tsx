import type { Metadata } from "next";
import PlayerRecord from "@/components/admin/PlayerRecord";
import { getDictionary } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return {
    title: t.meta.adminPlayerTitle,
  };
}

export default async function AdminPlayerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PlayerRecord playerId={id} />;
}
