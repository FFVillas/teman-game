import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PlayerProfileView from "@/components/profile/PlayerProfileView";
import { loadMatches, loadProfile } from "@/lib/profile-loader";
import { getDictionary } from "@/i18n/server";
import { format } from "@/i18n/format";

interface ProfilePageProps {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({
  params,
}: ProfilePageProps): Promise<Metadata> {
  const { username } = await params;
  const profile = await loadProfile(username);
  const t = await getDictionary();

  return {
    title: profile
      ? format(t.meta.profileTitle, { name: profile.username })
      : t.meta.playerNotFoundTitle,
    description: profile
      ? format(t.meta.profileDesc, { name: profile.username })
      : undefined,
  };
}

export default async function PlayerProfilePage({
  params,
}: ProfilePageProps) {
  const { username } = await params;
  const profile = await loadProfile(username);

  if (!profile) {
    notFound();
  }
  const matches = await loadMatches(profile);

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
