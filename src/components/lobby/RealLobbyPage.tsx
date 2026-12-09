import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RealLobbyDetail from "@/components/lobby/RealLobbyDetail";
import { createClient, getUserId } from "@/lib/supabase/server";
import { fetchGameCatalog, fetchMyRankName } from "@/lib/games";
import { fetchLobbyDetail } from "@/lib/lobbies";
import { getDictionary } from "@/i18n/server";
import { format } from "@/i18n/format";

/**
 * A lobby from the database, for any game. Both lobby routes use this:
 * `lfg/valorant/lobby/[id]` (which also still serves the mock lobbies) and
 * `lfg/[game]/lobby/[id]`. Anyone can open a lobby; what they can do on the
 * page depends on who they are (leader, member, applicant, visitor).
 */
export async function realLobbyMetadata(id: string): Promise<Metadata> {
  const t = await getDictionary();
  const supabase = await createClient();
  const { data } = await supabase
    .from("lobby")
    .select("name, description")
    .eq("id", id)
    .maybeSingle();
  return data
    ? {
        title: format(t.meta.lobbyTitle, { lobby: data.name }),
        description: data.description ?? undefined,
      }
    : { title: t.meta.lobbyNotFoundTitle };
}

export default async function RealLobbyPage({
  slug,
  id,
}: {
  slug: string;
  id: string;
}) {
  const supabase = await createClient();
  const [catalog, userId] = await Promise.all([fetchGameCatalog(supabase), getUserId()]);
  const game = catalog.find((entry) => entry.slug === slug);
  if (!game) notFound();

  const [data, myRank] = await Promise.all([
    fetchLobbyDetail(supabase, game, id, userId),
    fetchMyRankName(supabase, catalog, slug, userId),
  ]);
  if (!data) notFound();

  return (
    <>
      <Navbar />
      <main className="flex flex-1 flex-col">
        <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-4 px-6 py-10">
          <RealLobbyDetail
            data={data}
            game={game}
            viewerId={userId}
            myRank={myRank}
          />
        </div>
      </main>
      <Footer />
    </>
  );
}
