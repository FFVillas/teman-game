import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BackLink from "@/components/BackLink";
import MatchHistoryList from "@/components/profile/MatchHistoryList";
import { pendingReviews } from "@/data/match-history";
import { loadMatches, loadProfile } from "@/lib/profile-loader";
import { getDictionary } from "@/i18n/server";
import { format } from "@/i18n/format";

interface MatchesPageProps {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({
  params,
}: MatchesPageProps): Promise<Metadata> {
  const { username } = await params;
  const profile = await loadProfile(username);
  const t = await getDictionary();

  return {
    title: profile
      ? format(t.meta.matchesTitle, { name: profile.username })
      : t.meta.playerNotFoundTitle,
  };
}

export default async function MatchesPage({ params }: MatchesPageProps) {
  const t = await getDictionary();
  const { username } = await params;
  const profile = await loadProfile(username);
  if (!profile) notFound();

  const matches = await loadMatches(profile);
  const isOwner = Boolean(profile.isOwner);
  const unrated = matches.reduce(
    (total, match) => total + pendingReviews(match).length,
    0
  );

  return (
    <>
      <Navbar />
      <main className="flex flex-1 flex-col">
        <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-4 px-6 py-10">
          <BackLink
            label={t.profile.backToProfile}
            href={isOwner ? "/profile/me" : `/profile/${profile.slug}`}
          />

          <div className="flex flex-col gap-4 rounded-2xl border border-border-strong bg-bg-card-alt p-5 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-col gap-1">
                <h1 className="text-xl font-extrabold tracking-tight text-white">
                  {t.profile.matchHistoryTitle}
                </h1>
                <p className="text-xs text-text-muted">
                  {format(t.profile.completedLobbiesOf, {
                    count: matches.length,
                    lobbyWord:
                      matches.length === 1
                        ? t.profile.lobbyWord
                        : t.profile.lobbiesWord,
                    username: profile.username,
                  })}
                </p>
              </div>

              {isOwner && unrated > 0 && (
                <span className="rounded-md bg-star/15 px-2.5 py-1 text-[11px] font-bold text-star">
                  {unrated === 1
                    ? t.profile.ratingStillOpenOne
                    : format(t.profile.ratingsStillOpen, { count: unrated })}
                </span>
              )}
            </div>

            <MatchHistoryList
              matches={matches}
              slug={profile.slug}
              isOwner={isOwner}
              owner={{ name: profile.username, avatar: profile.avatar }}
            />
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
