import type { Metadata } from "next";
import RealLobbyEditPage from "@/components/lobby/RealLobbyEditPage";
import { getDictionary } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return {
    title: t.meta.editLobbyTitle,
  };
}

/** Edit a real Valorant lobby (the mock lobbies have no edit screen). */
export default async function EditValorantLobbyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <RealLobbyEditPage slug="valorant" id={id} />;
}
