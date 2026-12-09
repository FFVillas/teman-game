import type { Metadata } from "next";
import RealLobbyEditPage from "@/components/lobby/RealLobbyEditPage";
import { getDictionary } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return {
    title: t.meta.editLobbyTitle,
  };
}

/** Edit a real lobby, for every game except Valorant (its route is next to this one). */
export default async function EditGameLobbyPage({
  params,
}: {
  params: Promise<{ game: string; id: string }>;
}) {
  const { game, id } = await params;
  return <RealLobbyEditPage slug={game} id={id} />;
}
