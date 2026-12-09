import type { Metadata } from "next";
import RealLobbyChatPage from "@/components/lobby/RealLobbyChatPage";
import { getDictionary } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return {
    title: t.meta.lobbyChatTitle,
  };
}

/** A real lobby's chat, for every game except Valorant (its route is next to this one). */
export default async function GameLobbyChatPage({
  params,
}: {
  params: Promise<{ game: string; id: string }>;
}) {
  const { game, id } = await params;
  return <RealLobbyChatPage slug={game} id={id} />;
}
