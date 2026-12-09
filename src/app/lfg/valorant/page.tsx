import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import LiveRefresh from "@/components/LiveRefresh";
import Footer from "@/components/Footer";
import LfgHero from "@/components/lfg/LfgHero";
import LfgSearchBar from "@/components/lfg/LfgSearchBar";
import LfgToolbar from "@/components/lfg/LfgToolbar";
import LfgTeamGrid from "@/components/lfg/LfgTeamGrid";
import ActiveLobbyBanner from "@/components/lfg/ActiveLobbyBanner";
import { createClient, getUserId } from "@/lib/supabase/server";
import { fetchGameCatalog } from "@/lib/games";
import { fetchMyLobbies } from "@/lib/lobbies";
import { isFiltered, parseLobbyFilters } from "@/lib/lobby-filters";
import { recommendLobbies } from "@/lib/lobby-ranking";
import { getDictionary } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return {
    title: t.meta.lfgValorantTitle,
    description: t.meta.lfgValorantDesc,
  };
}

// Valorant keeps its own static route (it is the same page as the other five
// games' now that the news row is gone; see local-only/news). The others share
// `app/lfg/[game]/page.tsx`; a static folder wins over the dynamic one.
export default async function LfgValorantPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = parseLobbyFilters(await searchParams);
  const supabase = await createClient();
  const [catalog, userId] = await Promise.all([fetchGameCatalog(supabase), getUserId()]);
  const game = catalog.find((g) => g.slug === "valorant");
  const [list, mine] = await Promise.all([
    game ? recommendLobbies(supabase, game, userId, filters) : null,
    userId ? fetchMyLobbies(supabase, userId) : null,
  ]);
  const teams = list?.lobbies ?? [];
  const myRank = list?.viewer?.rankName ?? "";

  return (
    <>
      <Navbar />
      {/* The list, its slot counts and "Your lobby" change as people post,
          join and leave, so the page re-reads itself when they do. */}
      {game && (
        <LiveRefresh
          enabled={Boolean(userId)}
          subscriptions={[
            { table: "lobby", filter: `game_id=eq.${game.id}` },
            { table: "applications", filter: `game_id=eq.${game.id}` },
          ]}
        />
      )}
      <main className="flex flex-1 flex-col">
        <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-4 px-6 py-12">
          <LfgHero
            gameIcon="/icons/lfg-page-valorant.svg"
            gameName="Valorant"
          />

          <ActiveLobbyBanner
            lobby={mine?.current ?? null}
            scheduled={mine?.scheduled}
          />

          <LfgSearchBar gameSlug="valorant" game={game} filters={filters} myRank={myRank} />

          <LfgToolbar gameSlug="valorant" resultCount={teams.length} filters={filters} />

          <LfgTeamGrid
            key={JSON.stringify(filters)}
            teams={teams}
            filtered={isFiltered(filters)}
            failed={!game || Boolean(list?.failed)}
            gameName="Valorant"
            game={game}
            myRank={myRank}
          />
        </div>
      </main>
      <Footer />
    </>
  );
}
