import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BackLink from "@/components/BackLink";
import {
  LegalBullet as Bullet,
  LegalSection as Section,
  LegalSubSection as SubSection,
} from "@/components/legal/LegalDoc";
import { getDictionary } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return {
    title: t.meta.privacyTitle,
    description: t.meta.privacyDesc,
  };
}

export default async function PrivacyPolicyPage() {
  const t = await getDictionary();

  return (
    <>
      <Navbar />
      <main className="flex flex-1 flex-col">
        <div className="mx-auto flex w-full max-w-[760px] flex-col px-6 py-12">
          <BackLink label={t.common.back} href="/" />

          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {t.privacy.title}
            </h1>
            <p className="text-xs text-text-muted">{t.privacy.updated}</p>
          </div>

          <p className="mt-6 text-sm leading-relaxed text-text-subtle sm:text-[15px]">
            {t.privacy.intro}
          </p>

          <div className="mt-12 flex flex-col gap-10">
            <Section title={t.privacy.collectTitle}>
              <p>{t.privacy.collectIntro}</p>

              <SubSection number={1} title={t.privacy.youProvide}>
                <ul className="flex list-disc flex-col gap-2.5 pl-5">
                  <Bullet label={t.privacy.accountInfo}>
                    {t.privacy.accountInfoBody}
                  </Bullet>
                  <Bullet label={t.privacy.profileInfo}>
                    {t.privacy.profileInfoBody}
                  </Bullet>
                  <Bullet label={t.privacy.dob}>{t.privacy.dobBody}</Bullet>
                  <Bullet label={t.privacy.perGame}>
                    {t.privacy.perGameBody}
                  </Bullet>
                  <Bullet label={t.privacy.contentYouCreate}>
                    {t.privacy.contentYouCreateBody}
                  </Bullet>
                </ul>
              </SubSection>

              <SubSection number={2} title={t.privacy.cookies}>
                <p>{t.privacy.cookiesBody}</p>
              </SubSection>
            </Section>

            <Section title={t.privacy.useTitle}>
              <p>{t.privacy.useIntro}</p>
              <ul className="flex list-disc flex-col gap-2.5 pl-5">
                <Bullet label={t.privacy.matchmaking}>
                  {t.privacy.matchmakingBody}
                </Bullet>
                <Bullet label={t.privacy.publicProfile}>
                  {t.privacy.publicProfileBody}
                </Bullet>
                <Bullet label={t.privacy.runningLobbies}>
                  {t.privacy.runningLobbiesBody}
                </Bullet>
                <Bullet label={t.privacy.moderation}>
                  {t.privacy.moderationBody}
                </Bullet>
                <Bullet label={t.privacy.accountSecurity}>
                  {t.privacy.accountSecurityBody}
                </Bullet>
              </ul>
            </Section>

            <Section title={t.privacy.visibleTitle}>
              <p>{t.privacy.visibleBody}</p>
            </Section>

            <Section title={t.privacy.storeTitle}>
              <p>{t.privacy.storeBody}</p>
            </Section>

            <Section title={t.privacy.choicesTitle}>
              <ul className="flex list-disc flex-col gap-2.5 pl-5">
                <Bullet label={t.privacy.editProfile}>
                  {t.privacy.editProfileBody}
                </Bullet>
                <Bullet label={t.privacy.changePicture}>
                  {t.privacy.changePictureBody}
                </Bullet>
                <Bullet label={t.privacy.deleteAccount}>
                  {t.privacy.deleteAccountBody}
                </Bullet>
              </ul>
            </Section>

            <Section title={t.privacy.childrenTitle}>
              <p>{t.privacy.childrenBody}</p>
            </Section>

            <Section title={t.privacy.changesTitle}>
              <p>{t.privacy.changesBody}</p>
            </Section>

            <Section title={t.privacy.contactTitle}>
              <p>{t.privacy.contactBody}</p>
            </Section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
