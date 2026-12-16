"use client";

import { useCallback, useEffect, useState } from "react";
import type { LobbyReview } from "@/components/lobby/RatingModal";
import { useAuth } from "@/contexts/AuthContext";
import type { ReportSubmission } from "@/data/lfg-lobby";
import type { PersonalityTag } from "@/data/player-profiles";
import { reportErrorText, submitReport } from "@/lib/reports";
import { ratingErrorText, submitReview } from "@/lib/reviews";
import { useT } from "@/i18n/client";
import { createClient } from "@/lib/supabase/client";
import { fetchTagCatalog, fetchTagStrengths, tagsByStrength } from "@/lib/tags";

/**
 * What the rating queue needs to save for real: the personality tags in
 * each teammate's own order (strongest first, nothing picked for you, as the
 * proposal asks), and the two writes, a rating and a report.
 *
 * `submitReview` and `submitReport` return codes, because `src/lib` can't
 * know the reader's language. This is a client hook, so it can — it is where
 * the codes become sentences, and the modal above it only ever sees words.
 */
export function useRating(lobbyId: string, teammateIds: string[]) {
  const t = useT();
  const { user } = useAuth();
  const [catalog, setCatalog] = useState<{ id: number; name: PersonalityTag }[]>([]);
  const [strengths, setStrengths] = useState<Map<string, Map<number, number>>>(new Map());
  const idsKey = teammateIds.join(",");

  useEffect(() => {
    if (!idsKey) return;
    let cancelled = false;
    const supabase = createClient();
    Promise.all([fetchTagCatalog(supabase), fetchTagStrengths(supabase, idsKey.split(","))]).then(
      ([tags, byUser]) => {
        if (cancelled) return;
        setCatalog(tags);
        setStrengths(byUser);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [idsKey]);

  const tagsFor = useCallback(
    (teammateId: string): string[] => tagsByStrength(catalog, strengths.get(teammateId)),
    [catalog, strengths],
  );

  const saveReview = useCallback(
    async (review: LobbyReview) => {
      const failure = await submitReview(createClient(), {
        lobbyId,
        rateeId: review.targetId,
        stars: review.stars,
        reason: review.reason,
        comment: review.comment,
        tagIds: catalog.filter((tag) => review.tags.includes(tag.name)).map((tag) => tag.id),
      });
      return failure ? ratingErrorText(t, failure) : null;
    },
    [catalog, lobbyId, t],
  );

  const saveReport = useCallback(
    async (report: ReportSubmission) => {
      if (!user) return reportErrorText(t, "not_signed_in");
      const failure = await submitReport(createClient(), user.id, {
        ...report,
        lobbyId,
      });
      return failure ? reportErrorText(t, failure) : null;
    },
    [lobbyId, t, user],
  );

  return { tagsFor, saveReview, saveReport };
}
