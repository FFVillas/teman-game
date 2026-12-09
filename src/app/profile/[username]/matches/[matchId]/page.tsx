import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import MatchDetailView from "@/components/profile/MatchDetailView";
import { loadMatches, loadProfile } from "@/lib/profile-loader";
import { getDictionary } from "@/i18n/server";
import { format } from "@/i18n/format";

interface MatchDetailPageProps {
  params: Promise<{ username: string; matchId: string }>;
}

async function loadMatch(username: string, matchId: string) {
  const profile = await loadProfile(username);
  if (!profile) return null;
  const match = (await loadMatches(profile)).find((entry) => entry.id === matchId);
  return match ? { profile, match } : null;
}

export async function generateMetadata({
  params,
}: MatchDetailPageProps): Promise<Metadata> {
  const { username, matchId } = await params;
  const found = await loadMatch(username, matchId);
  const t = await getDictionary();

  return {
    title: found
      ? format(t.meta.lobbyTitle, { lobby: found.match.lobbyName })
      : t.meta.matchNotFoundTitle,
    // `lobbyType` is the mode's own name ("Competitive"), a proper noun, so
    // it goes in as it is rather than being lowercased into the sentence.
    description: found
      ? format(t.meta.matchDesc, {
          type: found.match.lobbyType,
          date: found.match.endedOn,
        })
      : undefined,
  };
}

export default async function MatchDetailPage({
  params,
}: MatchDetailPageProps) {
  const { username, matchId } = await params;
  const found = await loadMatch(username, matchId);
  if (!found) notFound();
  const { profile, match } = found;

  return (
    <>
      <Navbar />
      <main className="flex flex-1 flex-col">
        <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-4 px-6 py-10">
          <MatchDetailView
            match={match}
            slug={profile.slug}
            username={profile.username}
            ownerAvatar={profile.avatar}
            isOwner={Boolean(profile.isOwner)}
            live={Boolean(profile.userId)}
          />
        </div>
      </main>
      <Footer />
    </>
  );
}
