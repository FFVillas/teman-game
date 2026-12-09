import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BackLink from "@/components/BackLink";
import { LegalSection as Section } from "@/components/legal/LegalDoc";
import { getDictionary } from "@/i18n/server";
import { formatNodes } from "@/i18n/nodes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return {
    title: t.meta.supportTitle,
    description: t.meta.supportDesc,
  };
}

function Faq({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h3 className="text-sm font-bold text-white sm:text-base">{q}</h3>
      <p className="text-sm leading-relaxed text-text-subtle sm:text-[15px]">
        {children}
      </p>
    </div>
  );
}

/** A path through the app's menus, shown in bold inside an answer. */
function Path({ children }: { children: React.ReactNode }) {
  return <span className="font-semibold text-white">{children}</span>;
}

export default async function SupportPage() {
  const t = await getDictionary();
  const s = t.support;
  return (
    <>
      <Navbar />
      <main className="flex flex-1 flex-col">
        <div className="mx-auto flex w-full max-w-[760px] flex-col px-6 py-12">
          <BackLink label={t.common.back} href="/" />

          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {s.title}
            </h1>
            <p className="text-xs text-text-muted">{s.lastUpdated}</p>
          </div>

          <p className="mt-6 text-sm leading-relaxed text-text-subtle sm:text-[15px]">
            {s.intro}
          </p>

          <div className="mt-12 flex flex-col gap-10">
            <Section title={s.accountSection}>
              <Faq q={s.gamesQ}>
                {formatNodes(s.gamesA, { path: <Path>{s.gamesPath}</Path> })}
              </Faq>
              <Faq q={s.pictureQ}>
                {formatNodes(s.pictureA, { path: <Path>{s.picturePath}</Path> })}
              </Faq>
              <Faq q={s.dobQ}>{s.dobA}</Faq>
            </Section>

            <Section title={s.lobbiesSection}>
              <Faq q={s.recommendQ}>{s.recommendA}</Faq>
              <Faq q={s.oneLobbyQ}>{s.oneLobbyA}</Faq>
              <Faq q={s.lobbyEndsQ}>{s.lobbyEndsA}</Faq>
            </Section>

            <Section title={s.friendsSection}>
              <Faq q={s.addFriendQ}>
                {formatNodes(s.addFriendA, {
                  discover: <Path>{s.discoverPath}</Path>,
                  pending: <Path>{s.pendingPath}</Path>,
                })}
              </Faq>
              <Faq q={s.blockQ}>{s.blockA}</Faq>
            </Section>

            <Section title={s.safetySection}>
              <Faq q={s.reportQ}>{s.reportA}</Faq>
              <Faq q={s.anonymousQ}>{s.anonymousA}</Faq>
              <Faq q={s.appealQ}>{s.appealA}</Faq>
            </Section>

            <Section title={s.contactSection}>
              <p>{s.contactIntro}</p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <a
                  href="mailto:TemanGame3@gmail.com"
                  className="flex flex-1 items-center gap-3 rounded-xl border border-border-default bg-bg-page px-4 py-3.5 transition-colors hover:border-border-strong"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand/15">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path
                        d="M2 4.5C2 3.67157 2.67157 3 3.5 3H12.5C13.3284 3 14 3.67157 14 4.5V11.5C14 12.3284 13.3284 13 12.5 13H3.5C2.67157 13 2 12.3284 2 11.5V4.5Z"
                        stroke="currentColor"
                        className="text-brand"
                        strokeWidth="1.3"
                      />
                      <path
                        d="M2.5 4.5L8 8.5L13.5 4.5"
                        stroke="currentColor"
                        className="text-brand"
                        strokeWidth="1.3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  <span className="flex flex-col">
                    <span className="text-xs font-bold text-white">{s.email}</span>
                    <span className="text-[13px] text-text-muted">
                      TemanGame3@gmail.com
                    </span>
                  </span>
                </a>

                <a
                  href="https://discord.gg/sx8gWPsTC"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-1 items-center gap-3 rounded-xl border border-border-default bg-bg-page px-4 py-3.5 transition-colors hover:border-border-strong"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-discord">
                    {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
                    <img src="/icons/social-discord.svg" alt="" width={18} height={14} />
                  </span>
                  <span className="flex flex-col">
                    <span className="text-xs font-bold text-white">Discord</span>
                    <span className="text-[13px] text-text-muted">
                      {s.discordHint}
                    </span>
                  </span>
                </a>
              </div>
            </Section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
