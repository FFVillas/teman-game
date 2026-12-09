import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PlayerProfileView from "@/components/profile/PlayerProfileView";
import { createClient, getUserId } from "@/lib/supabase/server";
import { fetchProfileById, fetchSanctionHistory, profileFromRow } from "@/lib/profiles";
import { withNext } from "@/lib/auth-redirect";
import { fetchGameCatalog, fetchPlayerGames } from "@/lib/games";
import { fetchPlayerMatches } from "@/lib/matches";
import { getDictionary, getLocale } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return {
    title: t.meta.myProfileTitle,
    description: t.meta.myProfileDesc,
  };
}

export default async function MyProfilePage() {
  const [supabase, userId, t, locale] = await Promise.all([
    createClient(),
    getUserId(),
    getDictionary(),
    getLocale(),
  ]);
  if (!userId) redirect(withNext("/login", "/profile/me"));

  const catalog = await fetchGameCatalog(supabase);
  const [row, gameSetups, matches, sanctions] = await Promise.all([
    fetchProfileById(supabase, userId),
    fetchPlayerGames(supabase, userId),
    fetchPlayerMatches(supabase, catalog, userId, userId, t, locale),
    fetchSanctionHistory(supabase, userId),
  ]);
  // Staff accounts live in `admins`, not `profiles`, so there's no row.
  if (!row) notFound();

  const profile = profileFromRow(row, { isOwner: true, gameSetups, sanctions });

  return (
    <>
      <Navbar />
      <main className="flex flex-1 flex-col">
        <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-4 px-6 py-10">
          <PlayerProfileView profile={profile} matches={matches} />
        </div>
      </main>
      <Footer />
    </>
  );
}
