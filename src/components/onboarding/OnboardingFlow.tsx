"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Logo from "@/components/Logo";
import { sanitizeNextPath } from "@/lib/auth-redirect";
import { useNotifications } from "@/contexts/NotificationContext";
import { useAuth } from "@/contexts/AuthContext";
import { createClient } from "@/lib/supabase/client";
import {
  DEFAULT_TIMEZONE,
  MAX_PERSONALITY_TAGS,
  MIN_PERSONALITY_TAGS,
} from "@/data/profile-options";
import { regionsFor } from "@/data/game-regions";
import { saveGameSetup, type GameInfo } from "@/lib/games";
import { gameProfileProblem } from "@/lib/game-profile";
import { saveDateOfBirth } from "@/lib/profiles";
import { saveUserTags } from "@/lib/tags";
import { saveErrorText } from "@/lib/save-errors";
import type { PersonalityTag } from "@/data/player-profiles";
import { emptyDateParts, joinDate } from "@/lib/age";
import { validateDossier } from "@/components/profile/DossierFields";
import GamesStep from "./GamesStep";
import AboutYouStep, { type AboutYou } from "./AboutYouStep";
import RankRoleStep, {
  emptyGameProfile,
  type GameProfile,
} from "./RankRoleStep";
import PlaystyleStep from "./PlaystyleStep";
import ConnectStep, { type ConnectedProvider } from "./ConnectStep";
import { useT } from "@/i18n/client";
import { format } from "@/i18n/format";
import type { Dictionary } from "@/i18n/dictionaries/en";

type StepId = "games" | "rank" | "about" | "playstyle" | "connect";

const STEP_LABEL: Record<StepId, keyof Dictionary["onboarding"]> = {
  games: "stepGames",
  rank: "stepRank",
  about: "stepAbout",
  playstyle: "stepPlaystyle",
  connect: "stepConnect",
};

const emptyAboutYou: AboutYou = {
  dobParts: emptyDateParts,
  gender: "",
  languages: [],
  schedule: { days: [], start: "", end: "", timezone: DEFAULT_TIMEZONE },
};

export default function OnboardingFlow({ catalog }: { catalog: GameInfo[] }) {
  const t = useT();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useNotifications();
  const { logout } = useAuth();
  const destination = sanitizeNextPath(searchParams.get("next"));

  // Game slugs, in the order they were picked. Details are keyed by slug too.
  const [selectedGames, setSelectedGames] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [gameDetails, setGameDetails] = useState<Record<string, GameProfile>>({});
  const [about, setAbout] = useState<AboutYou>(emptyAboutYou);
  const [aboutErrors, setAboutErrors] = useState<{
    dateOfBirth?: string;
    schedule?: string;
  }>({});
  // null, not 3: pre-selecting "Seimbang" wrote a playstyle the player never
  // chose, and Pa carries the heaviest weight in Persamaan 3.1 (0.40).
  const [playstyle, setPlaystyle] = useState<number | null>(null);
  const [personalityTags, setPersonalityTags] = useState<PersonalityTag[]>([]);
  const [connected, setConnected] = useState<Set<ConnectedProvider>>(new Set());
  const [stepIndex, setStepIndex] = useState(0);

  // The three compulsory answers come first — date of birth ("about"),
  // then playstyle and tags — so everything after them can be skipped
  // without leaving the account half set up. "rank" only makes sense once at
  // least one game is picked, so it isn't shown as an empty step otherwise.
  const steps: StepId[] = useMemo(
    () =>
      selectedGames.length > 0
        ? ["about", "playstyle", "games", "rank", "connect"]
        : ["about", "playstyle", "games", "connect"],
    [selectedGames.length],
  );
  const step = steps[stepIndex];
  const isLastStep = stepIndex === steps.length - 1;

  function toggleGame(game: string) {
    setSelectedGames((prev) =>
      prev.includes(game) ? prev.filter((g) => g !== game) : [...prev, game],
    );
  }

  function updateGameProfile(
    game: string,
    patch: Partial<GameProfile> | ((current: GameProfile) => Partial<GameProfile>),
  ) {
    setGameDetails((prev) => {
      const current = { ...emptyGameProfile, ...prev[game] };
      const resolved = typeof patch === "function" ? patch(current) : patch;
      return { ...prev, [game]: { ...current, ...resolved } };
    });
  }

  function updateAbout(patch: Partial<AboutYou>) {
    setAboutErrors({});
    setAbout((prev) => ({ ...prev, ...patch }));
  }

  function toggleTag(tag: PersonalityTag) {
    setPersonalityTags((prev) => {
      if (prev.includes(tag)) return prev.filter((t) => t !== tag);
      // At the cap, further picks are ignored — PlaystyleStep says so and
      // dims the remaining tags.
      if (prev.length >= MAX_PERSONALITY_TAGS) return prev;
      return [...prev, tag];
    });
  }

  function toggleProvider(provider: ConnectedProvider) {
    setConnected((prev) => {
      const next = new Set(prev);
      if (next.has(provider)) next.delete(provider);
      else next.add(provider);
      return next;
    });
  }

  /**
   * "Skip for now" only appears after the compulsory steps, so skipping means
   * "save what's required and finish". The step on screen records nothing:
   * skipping games drops the picked games, skipping rank keeps the games but
   * not their details, skipping accounts drops nothing that is saved anyway.
   */
  function skip() {
    if (step === "games") finish({ games: [], details: {} });
    else if (step === "rank") finish({ details: {} });
    else finish();
  }

  async function finish(
    override: { games?: string[]; details?: Record<string, GameProfile> } = {},
  ) {
    const games = override.games ?? selectedGames;
    const allDetails = override.details ?? gameDetails;
    setSaving(true);
    setSaveError(null);

    const supabase = createClient();
    const { data } = await supabase.auth.getUser();
    const userId = data.user?.id;
    if (!userId) {
      setSaving(false);
      setSaveError(t.onboarding.signedOut);
      return;
    }

    const hasSchedule =
      about.schedule.days.length > 0 || Boolean(about.schedule.start);

    const { error: profileError } = await supabase
      .from("profiles")
      .update({
        playstyle,
        gender: about.gender || null,
        languages: about.languages,
        play_days: about.schedule.days,
        play_start: about.schedule.start || null,
        play_end: about.schedule.end || null,
        // Only recorded once there's a schedule, so the default offset
        // isn't stored as if it had been chosen.
        timezone: hasSchedule ? about.schedule.timezone : null,
      })
      .eq("id", userId);
    if (profileError) {
      setSaving(false);
      setSaveError(t.onboarding.saveFailed);
      return;
    }

    // Tags are rows in `user_tag` now, so they save on their own.
    const tagError = await saveUserTags(supabase, userId, personalityTags);
    if (tagError) {
      setSaving(false);
      setSaveError(saveErrorText(t, tagError));
      return;
    }

    // Private, so it lives in its own table. Skipped entirely when the step
    // was left blank. A failure sends the player back to the step that
    // holds the field instead of losing the rest silently.
    const dateOfBirth = joinDate(about.dobParts);
    if (dateOfBirth) {
      const dobError = await saveDateOfBirth(supabase, userId, dateOfBirth);
      if (dobError) {
        setSaving(false);
        setAboutErrors({ dateOfBirth: saveErrorText(t, dobError) });
        setStepIndex(steps.indexOf("about"));
        return;
      }
    }

    // One game at a time. Saving a game is safe to repeat (update, else
    // insert, roles replaced as a set), so a retry after a partial failure
    // simply redoes the lot. Connected accounts still have no table, so
    // that step is not saved yet.
    // Check every game's account fields first, so a typo in the last game
    // doesn't leave the earlier ones half saved.
    for (const slug of games) {
      const problem = gameProfileProblem(t, slug, allDetails[slug] ?? emptyGameProfile);
      if (problem) {
        setSaving(false);
        setSaveError(
          `${catalog.find((g) => g.slug === slug)?.name ?? slug}: ${problem}`,
        );
        setStepIndex(Math.max(0, steps.indexOf("rank")));
        return;
      }
    }

    for (const slug of games) {
      const game = catalog.find((g) => g.slug === slug);
      if (!game) continue;
      const details = allDetails[slug] ?? emptyGameProfile;

      const failure = await saveGameSetup(supabase, userId, {
        gameId: game.id,
        inGameName: details.username,
        accountId: details.accountId,
        zoneId: details.zoneId,
        region: details.region || regionsFor(slug).default,
        rankId: game.ranks.find((rank) => rank.name === details.rank)?.id ?? null,
        roleIds: game.roles
          .filter((role) => details.roles.includes(role.name))
          .map((role) => role.id),
        favoriteRoleIds: game.roles
          .filter((role) => details.favoriteRoles.includes(role.name))
          .map((role) => role.id),
      });
      if (failure) {
        setSaving(false);
        setSaveError(
          format(t.onboarding.saveGameFailed, { game: game.name }),
        );
        return;
      }
    }

    toast({
      tone: "success",
      title: t.onboarding.doneTitle,
      body: t.onboarding.doneBody,
    });
    router.push(destination);
  }

  function handleContinue() {
    // Partial dates and a half-filled play window would both be rejected by
    // the database, so they're caught here with a readable message.
    if (step === "about" || isLastStep) {
      const found = validateDossier(
        { dobParts: about.dobParts, schedule: about.schedule },
        t,
      );
      // Required here (not on the edit form, where it's already set): whether
      // a player needs a guardian's consent (UU PDP) depends on the date.
      if (!found.dateOfBirth && !joinDate(about.dobParts)) {
        found.dateOfBirth = t.fields.dobRequired;
      }
      if (found.dateOfBirth || found.schedule) {
        setAboutErrors(found);
        // Skipping ahead from a later step shouldn't silently drop the fix.
        if (step !== "about") setStepIndex(steps.indexOf("about"));
        return;
      }
    }

    if (isLastStep) {
      finish();
      return;
    }
    setStepIndex((i) => i + 1);
  }

  function handleBack() {
    setStepIndex((i) => Math.max(0, i - 1));
  }

  /**
   * The playstyle step feeds the recommendation formula — Pa in Persamaan 3.2
   * and the tags in Persamaan 3.14 — so it cannot be skipped or left
   * half-filled. "About you" can't be skipped either (date of birth), but its
   * check runs on Continue, where it can say what's wrong.
   */
  const playstyleStepProblem =
    playstyle === null
      ? t.onboarding.pickPlaystyle
      : personalityTags.length < MIN_PERSONALITY_TAGS
        ? format(t.onboarding.pickTags, { min: MIN_PERSONALITY_TAGS })
        : null;
  const blockedHere = step === "playstyle" ? playstyleStepProblem : null;

  return (
    <div className="relative flex min-h-screen flex-col items-center px-4 py-8 sm:px-6 sm:py-12">
      <div className="absolute left-4 top-4 sm:left-6 sm:top-6">
        {/* Not a link: leaving from here lost every answer, and a
            client-side hop home slipped past proxy.ts's setup gate. */}
        <Logo asLink={false} />
      </div>

      {/* Only on the optional steps after them. "About you" holds the date
          of birth, "Playstyle" holds Pa and the tags the formula needs. */}
      {step !== "playstyle" && step !== "about" && (
        <button
          type="button"
          onClick={skip}
          disabled={saving}
          className="absolute right-4 top-4 text-xs font-semibold text-text-muted transition-colors hover:text-white sm:right-6 sm:top-6"
        >
          {t.onboarding.skip}
        </button>
      )}

      {/* On the compulsory steps there is no skip, so this is the way out
          (wrong account, or finishing later). Answers so far aren't saved,
          and the next sign-in comes back here. */}
      {(step === "playstyle" || step === "about") && (
        <button
          type="button"
          onClick={() => {
            logout();
            router.push("/");
          }}
          disabled={saving}
          className="absolute right-4 top-4 text-xs font-semibold text-text-muted transition-colors hover:text-white sm:right-6 sm:top-6"
        >
          {t.onboarding.logOut}
        </button>
      )}

      <div className="flex w-full max-w-[600px] flex-1 flex-col justify-center gap-6 py-16">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-1.5">
            {steps.map((id, index) => (
              <span
                key={id}
                className={`h-1 flex-1 rounded-full transition-colors ${
                  index <= stepIndex ? "bg-brand" : "bg-white/10"
                }`}
              />
            ))}
          </div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
            {format(t.onboarding.stepCounter, {
              current: stepIndex + 1,
              total: steps.length,
            })}{" "}
            · {t.onboarding[STEP_LABEL[step]]}
          </span>
        </div>

        <div className="rounded-2xl border border-border-strong bg-bg-card-alt p-6 sm:p-8">
          {step === "games" && (
            <GamesStep
              catalog={catalog}
              selected={selectedGames}
              onToggle={toggleGame}
            />
          )}
          {step === "rank" && (
            <RankRoleStep
              catalog={catalog}
              selectedGames={selectedGames}
              details={gameDetails}
              onUpdate={updateGameProfile}
            />
          )}
          {step === "about" && (
            <AboutYouStep
              value={about}
              onChange={updateAbout}
              errors={aboutErrors}
            />
          )}
          {step === "playstyle" && (
            <PlaystyleStep
              playstyle={playstyle}
              onPlaystyleChange={setPlaystyle}
              tags={personalityTags}
              onToggleTag={toggleTag}
            />
          )}
          {step === "connect" && (
            <ConnectStep connected={connected} onToggle={toggleProvider} />
          )}

          {saveError && (
            <p className="mt-6 text-xs text-danger" role="alert">
              {saveError}
            </p>
          )}

          <div className="mt-8 flex items-center justify-between border-t border-border-subtle pt-6">
            {stepIndex > 0 ? (
              <button
                type="button"
                onClick={handleBack}
                className="flex h-10 items-center justify-center rounded-lg border border-border-strong px-4 text-xs font-semibold text-text-subtle transition-colors hover:text-white"
              >
                {t.common.back}
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-3">
              {blockedHere && (
                <span className="text-xs text-text-muted">{blockedHere}</span>
              )}
              <button
                type="button"
                onClick={handleContinue}
                disabled={saving || Boolean(blockedHere)}
                className="flex h-10 items-center justify-center rounded-lg bg-brand px-6 text-xs font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving
                  ? t.onboarding.saving
                  : isLastStep
                    ? t.onboarding.finish
                    : t.onboarding.continue}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
