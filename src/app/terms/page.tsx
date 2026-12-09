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
    title: t.meta.termsTitle,
    description: t.meta.termsDesc,
  };
}

export default async function TermsOfServicePage() {
  const t = await getDictionary();

  return (
    <>
      <Navbar />
      <main className="flex flex-1 flex-col">
        <div className="mx-auto flex w-full max-w-[760px] flex-col px-6 py-12">
          <BackLink label={t.common.back} href="/" />

          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {t.terms.title}
            </h1>
            <p className="text-xs text-text-muted">{t.terms.updated}</p>
          </div>

          <p className="mt-6 text-sm leading-relaxed text-text-subtle sm:text-[15px]">
            {t.terms.intro}
          </p>

          <div className="mt-12 flex flex-col gap-10">
            <Section title={t.terms.accountTitle}>
              <SubSection number={1} title={t.terms.eligibility}>
                <p>{t.terms.eligibilityBody}</p>
              </SubSection>

              <SubSection number={2} title={t.terms.responsibility}>
                <ul className="flex list-disc flex-col gap-2.5 pl-5">
                  <Bullet label={t.terms.oneAccount}>
                    {t.terms.oneAccountBody}
                  </Bullet>
                  <Bullet label={t.terms.accurateInfo}>
                    {t.terms.accurateInfoBody}
                  </Bullet>
                  <Bullet label={t.terms.accountSecurity}>
                    {t.terms.accountSecurityBody}
                  </Bullet>
                </ul>
              </SubSection>
            </Section>

            <Section title={t.terms.rulesTitle}>
              <p>{t.terms.rulesIntro}</p>
              <ul className="flex list-disc flex-col gap-2.5 pl-5">
                <Bullet label={t.terms.noHarass}>{t.terms.noHarassBody}</Bullet>
                <Bullet label={t.terms.noCheat}>{t.terms.noCheatBody}</Bullet>
                <Bullet label={t.terms.noAbuseReports}>
                  {t.terms.noAbuseReportsBody}
                </Bullet>
                <Bullet label={t.terms.noScam}>{t.terms.noScamBody}</Bullet>
                <Bullet label={t.terms.noMisuse}>{t.terms.noMisuseBody}</Bullet>
              </ul>
            </Section>

            <Section title={t.terms.contentTitle}>
              <p>{t.terms.contentBody1}</p>
              <p>{t.terms.contentBody2}</p>
            </Section>

            <Section title={t.terms.reputationTitle}>
              <p>{t.terms.reputationIntro}</p>
              <ul className="flex list-disc flex-col gap-2.5 pl-5">
                <Bullet label={t.terms.honestFeedback}>
                  {t.terms.honestFeedbackBody}
                </Bullet>
                <Bullet label={t.terms.ratingsAnonymous}>
                  {t.terms.ratingsAnonymousBody}
                </Bullet>
                <Bullet label={t.terms.reportsConfidential}>
                  {t.terms.reportsConfidentialBody}
                </Bullet>
                <Bullet label={t.terms.sanctionPublic}>
                  {t.terms.sanctionPublicBody}
                </Bullet>
              </ul>
            </Section>

            <Section title={t.terms.moderationTitle}>
              <p>{t.terms.moderationIntro}</p>
              <ul className="flex list-disc flex-col gap-2.5 pl-5">
                <Bullet label={t.terms.warning}>{t.terms.warningBody}</Bullet>
                <Bullet label={t.terms.suspension}>
                  {t.terms.suspensionBody}
                </Bullet>
              </ul>
              <p>{t.terms.moderationOutro}</p>
            </Section>

            <Section title={t.terms.endingTitle}>
              <p>{t.terms.endingBody}</p>
            </Section>

            <Section title={t.terms.disclaimerTitle}>
              <p>{t.terms.disclaimerBody1}</p>
              <p>{t.terms.disclaimerBody2}</p>
            </Section>

            <Section title={t.terms.changesTitle}>
              <p>{t.terms.changesBody}</p>
            </Section>

            <Section title={t.terms.contactTitle}>
              <p>{t.terms.contactBody}</p>
            </Section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
