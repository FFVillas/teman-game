"use client";

import { useState } from "react";
import { EmptyState } from "@/components/EmptyState";
import { useT } from "@/i18n/client";
import { format } from "@/i18n/format";
import type { PlayerRating } from "@/lib/reviews";

/** Ratings the shown score is made of (Persamaan 3.9). */
const SCORE_WINDOW = 25;
const PAGE_SIZE = 10;
const STARS = [5, 4, 3, 2, 1] as const;

type Filter = "all" | "comments" | (typeof STARS)[number];

function Stars({ value, size }: { value: number; size: string }) {
  const t = useT();
  return (
    <span
      role="img"
      aria-label={format(t.ratings.starsOf, { count: value })}
      className={`leading-none tracking-tight ${size}`}
    >
      <span className="text-star">{"★".repeat(Math.round(value))}</span>
      <span className="text-white/15">{"★".repeat(5 - Math.round(value))}</span>
    </span>
  );
}

/**
 * Everything a player was rated, like the reviews on a shop page: the score
 * and how it spreads, then each rating with its comment. Nobody is named, and
 * the page says so; the data has no rater in it to show.
 */
export default function PlayerRatings({
  username,
  score,
  raters,
  ratings,
}: {
  username: string;
  score: number;
  /** Different players who rated them. */
  raters: number;
  /** Null when they couldn't be read. */
  ratings: PlayerRating[] | null;
}) {
  const t = useT();
  const [filter, setFilter] = useState<Filter>("all");
  const [shown, setShown] = useState(PAGE_SIZE);

  const all = ratings ?? [];
  const countOf = (stars: number) => all.filter((rating) => rating.stars === stars).length;
  const filtered = all.filter((rating) =>
    filter === "all"
      ? true
      : filter === "comments"
        ? Boolean(rating.comment)
        : rating.stars === filter,
  );

  const filters: { value: Filter; label: string; count: number }[] = [
    { value: "all", label: t.ratings.filterAll, count: all.length },
    {
      value: "comments",
      label: t.ratings.filterComments,
      count: all.filter((rating) => rating.comment).length,
    },
    ...STARS.map((stars) => ({ value: stars, label: `${stars} ★`, count: countOf(stars) })),
  ];

  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-border-strong bg-bg-card-alt p-5 sm:p-6">
      <div className="flex flex-col gap-1">
        <h1 className="break-words text-xl font-extrabold tracking-tight text-white">
          {format(t.ratings.title, { name: username })}
        </h1>
        <p className="text-xs text-text-muted">{t.ratings.anonymous}</p>
      </div>

      {ratings === null ? (
        <EmptyState mascot="error" title={t.ratings.failed} description={t.ratings.failedBody} />
      ) : all.length === 0 ? (
        <EmptyState mascot="rate" title={t.profile.noRatingsYet} description={t.ratings.emptyBody} />
      ) : (
        <>
          <div className="flex flex-col gap-5 rounded-xl border border-border-default bg-bg-page p-5 sm:flex-row sm:items-center sm:gap-8">
            <div className="flex shrink-0 flex-col items-center gap-1.5 sm:w-40">
              <p className="text-white">
                <span className="text-4xl font-extrabold">{score.toFixed(1)}</span>
                <span className="text-sm text-text-muted"> / 5</span>
              </p>
              <Stars value={score} size="text-lg" />
              <p className="text-center text-[11px] text-text-muted">
                {format(t.profile.ratedBy, {
                  count: raters,
                  playerWord: raters === 1 ? t.profile.player : t.profile.players,
                })}
              </p>
            </div>

            <ul className="flex flex-1 flex-col gap-1.5">
              {STARS.map((stars) => {
                const count = countOf(stars);
                return (
                  <li key={stars} className="flex items-center gap-3 text-xs text-text-muted">
                    <span className="w-7 shrink-0">{stars} ★</span>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                      <span
                        className="block h-full rounded-full bg-star"
                        style={{ width: `${(count / all.length) * 100}%` }}
                      />
                    </span>
                    <span className="w-7 shrink-0 text-right">{count}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          {all.length > SCORE_WINDOW && (
            <p className="text-[11px] text-text-muted">
              {format(t.ratings.windowNote, { count: SCORE_WINDOW })}
            </p>
          )}

          <div className="flex flex-wrap gap-2" role="group" aria-label={t.ratings.filterLabel}>
            {filters.map((option) => {
              const isActive = filter === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    setFilter(option.value);
                    setShown(PAGE_SIZE);
                  }}
                  className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                    isActive
                      ? "border-brand bg-brand/10 text-brand"
                      : "border-border-strong text-text-muted hover:border-white/30"
                  }`}
                >
                  {option.label} ({option.count})
                </button>
              );
            })}
          </div>

          {filtered.length === 0 ? (
            <EmptyState size="sm" title={t.ratings.noneMatch} />
          ) : (
            <ul className="flex flex-col divide-y divide-border-subtle">
              {filtered.slice(0, shown).map((rating, index) => (
                <li key={index} className="flex flex-col gap-1.5 py-4 first:pt-0 last:pb-0">
                  <Stars value={rating.stars} size="text-sm" />
                  {rating.comment ? (
                    <p className="whitespace-pre-line break-words text-sm leading-relaxed text-text-subtle">
                      {rating.comment}
                    </p>
                  ) : (
                    <p className="text-xs italic text-text-muted/70">{t.ratings.noComment}</p>
                  )}
                </li>
              ))}
            </ul>
          )}

          {filtered.length > shown && (
            <button
              type="button"
              onClick={() => setShown((count) => count + PAGE_SIZE)}
              className="h-10 self-center rounded-lg border border-border-strong px-5 text-xs font-semibold text-text-subtle transition-colors hover:border-white/30 hover:text-white"
            >
              {t.ratings.showMore}
            </button>
          )}
        </>
      )}
    </div>
  );
}
