import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BackLink from "@/components/BackLink";
import PlayerRatings from "@/components/profile/PlayerRatings";
import { loadProfile, loadRatings } from "@/lib/profile-loader";
import { getDictionary } from "@/i18n/server";
import { format } from "@/i18n/format";

interface RatingsPageProps {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({
  params,
}: RatingsPageProps): Promise<Metadata> {
  const { username } = await params;
  const profile = await loadProfile(username);
  const t = await getDictionary();

  return {
    title: profile
      ? format(t.meta.ratingsTitle, { name: profile.username })
      : t.meta.playerNotFoundTitle,
  };
}

export default async function RatingsPage({ params }: RatingsPageProps) {
  const t = await getDictionary();
  const { username } = await params;
  const profile = await loadProfile(username);
  if (!profile) notFound();

  const ratings = await loadRatings(profile);

  return (
    <>
      <Navbar />
      <main className="flex flex-1 flex-col">
        <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-4 px-6 py-10">
          <BackLink
            label={t.profile.backToProfile}
            href={profile.isOwner ? "/profile/me" : `/profile/${profile.slug}`}
          />
          <PlayerRatings
            username={profile.username}
            score={profile.ratingScore}
            raters={profile.raterCount ?? profile.reviewCount}
            ratings={ratings}
          />
        </div>
      </main>
      <Footer />
    </>
  );
}
