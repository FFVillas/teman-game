"use client";

import { useEffect, useState } from "react";
import StarRating from "./StarRating";
import ReportForm from "./ReportForm";
import UserAvatar from "@/components/UserAvatar";
import RatingFriendButton from "./RatingFriendButton";
import {
  reviewTags,
  type ReportTarget,
  type ReportSubmission,
} from "@/data/lfg-lobby";
import {
  LOW_RATING_MAX,
  RATING_COMMENT_MAX,
  lowRatingReasons,
  type LowRatingReason,
} from "@/data/review-options";
import { useT } from "@/i18n/client";
import { format } from "@/i18n/format";

export interface LobbyReview {
  targetId: string;
  stars: number;
  /** Required for 1–2 stars; never part of the score. */
  reason: LowRatingReason | null;
  tags: string[];
  /** Optional, whatever the stars. */
  comment: string;
}

interface RatingModalProps {
  /**
   * Everyone except the reviewer — you don't rate yourself. Typed loosely so
   * the same queue works for a live lobby's members and for teammates pulled
   * from a finished match in history.
   */
  teammates: ReportTarget[];
  lobbyName: string;
  game: string;
  lobbyId?: string;
  onClose: () => void;
  onComplete: (reviews: LobbyReview[], reports: ReportSubmission[]) => void;
  /** The tags to offer for a teammate, in order. Defaults to the mock list. */
  tagsFor?: (teammateId: string) => string[];
  /**
   * Save as you go (real lobbies). Each returns an error message or null; on
   * an error the queue stays on that teammate. Without them, the queue only
   * collects and hands everything to `onComplete` (mock lobbies).
   */
  onSaveReview?: (review: LobbyReview) => Promise<string | null>;
  onSaveReport?: (report: ReportSubmission) => Promise<string | null>;
}

/**
 * Steps through teammates one at a time rather than stacking a popup per
 * person — same "1 / 3" queue as the Figma review design. Closes the loop in
 * Activity Diagram 3: end lobby → rate → reputation recalculated.
 */
const iconButton =
  "flex size-9 items-center justify-center rounded-lg border border-border-strong transition-colors disabled:cursor-default";

export default function RatingModal({
  teammates,
  lobbyName,
  game,
  lobbyId,
  onClose,
  onComplete,
  tagsFor,
  onSaveReview,
  onSaveReport,
}: RatingModalProps) {
  const t = useT();
  const [index, setIndex] = useState(0);
  const [reviews, setReviews] = useState<LobbyReview[]>([]);
  const [reports, setReports] = useState<ReportSubmission[]>([]);
  const [stars, setStars] = useState(0);
  const [reason, setReason] = useState<LowRatingReason | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [reporting, setReporting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const player = teammates[index];
  if (!player) return null;

  const isLast = index === teammates.length - 1;
  const needsReason = stars > 0 && stars <= LOW_RATING_MAX;
  const tagOptions = tagsFor?.(player.id) ?? reviewTags;

  function resetForNext() {
    setStars(0);
    setReason(null);
    setTags([]);
    setComment("");
    setReporting(false);
    setError(null);
  }

  function pickStars(value: number) {
    setStars(value);
    if (value > LOW_RATING_MAX) setReason(null);
  }

  async function save<T>(item: T, write?: (item: T) => Promise<string | null>) {
    if (!write) return true;
    setSaving(true);
    setError(null);
    const failure = await write(item);
    setSaving(false);
    if (failure) setError(failure);
    return !failure;
  }

  /** Move to the next teammate, or finish if this was the last one. */
  function advance(nextReviews: LobbyReview[], nextReports: ReportSubmission[]) {
    if (isLast) {
      onComplete(nextReviews, nextReports);
      return;
    }
    setReviews(nextReviews);
    setReports(nextReports);
    setIndex((i) => i + 1);
    resetForNext();
  }

  async function commit(skip = false) {
    if (skip) {
      advance(reviews, reports);
      return;
    }
    const review: LobbyReview = {
      targetId: player.id,
      stars,
      reason,
      tags,
      comment: comment.trim(),
    };
    if (await save(review, onSaveReview)) advance([...reviews, review], reports);
  }

  async function submitReport(report: ReportSubmission) {
    if (await save(report, onSaveReport)) advance(reviews, [...reports, report]);
  }

  function toggleTag(tag: string) {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={format(t.lobby.ratePlayerOf, { name: player.name })}
        className="flex max-h-[95dvh] w-full max-w-[520px] flex-col gap-5 overflow-y-auto rounded-2xl border border-border-strong bg-bg-card-alt p-6"
      >
        <div className="flex items-start gap-4">
          <UserAvatar
            src={player.avatar}
            name={player.name}
            className="size-16 border-2 border-border-strong"
            textClassName="text-xl"
          />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-white">{player.name}</h2>
              {player.rank && (
                <>
                  <span className="text-text-muted">•</span>
                  <span className="flex items-center gap-1">
                    {/* eslint-disable-next-line @next/next/no-img-element -- static badge icon, no benefit from next/image optimization */}
                    <img src={player.rank.icon} alt="" className="size-3.5" />
                    <span
                      className={`text-xs font-bold ${player.rank.colorClass}`}
                    >
                      {player.rank.name}
                    </span>
                  </span>
                </>
              )}
            </div>
            <p className="truncate text-sm text-text-muted">{lobbyName}</p>
          </div>
          {/* Add friend (only while there's no friendship either way) and
              Report, as icons beside the name instead of a line of text. */}
          <div className="flex shrink-0 items-center gap-1.5">
            {onSaveReview && !reporting && (
              <RatingFriendButton targetId={player.id} className={iconButton} />
            )}
            {!reporting && (
              <button
                type="button"
                onClick={() => setReporting(true)}
                aria-label={format(t.lobby.reportPlayerOf, { name: player.name })}
                title={t.lobby.reportThisPlayer}
                className={`${iconButton} hover:border-danger`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
                <img src="/icons/report-flag.svg" alt="" className="size-4 opacity-80" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t.common.close}
              className="ml-1 text-2xl leading-none text-text-muted transition-colors hover:text-white"
            >
              ×
            </button>
          </div>
        </div>

        {reporting ? (
          <ReportForm
            player={player}
            game={game}
            lobbyId={lobbyId}
            onCancel={() => setReporting(false)}
            onSubmit={submitReport}
          />
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <span className="text-sm text-text-muted">
                {t.lobby.ratePlayer}
              </span>
              <StarRating value={stars} onChange={pickStars} />
              <p className="text-[11px] leading-relaxed text-text-muted">
                {t.lobby.ratingsAnonymous}
              </p>
            </div>

            {needsReason && (
              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-text-muted">
                  {t.lobby.whatWentWrong} <span className="text-danger">*</span>
                </span>
                <div
                  className="flex flex-wrap gap-2"
                  role="radiogroup"
                  aria-label={t.lobby.reasonLabel}
                >
                  {lowRatingReasons.map((option) => {
                    const isSelected = reason === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => setReason(option.value)}
                        className={`rounded-full border px-3 py-1.5 text-[11px] transition-colors ${
                          isSelected
                            ? "border-danger bg-danger/10 text-danger"
                            : "border-border-strong text-text-muted hover:border-white/30"
                        }`}
                      >
                        {t.lobby[option.labelKey]}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-text-muted">
                  {t.lobby.reasonRequired}
                </p>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-bold uppercase tracking-widest text-text-muted">
                {t.lobby.addTags}
              </span>
              <div className="flex flex-wrap gap-2">
                {tagOptions.map((tag) => {
                  const isSelected = tags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      aria-pressed={isSelected}
                      className={`rounded-full border px-3 py-1.5 text-[11px] transition-colors ${
                        isSelected
                          ? "border-brand bg-brand/10 text-brand"
                          : "border-border-strong text-text-muted hover:border-white/30"
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label
                htmlFor="rating-comment"
                className="text-[11px] font-bold uppercase tracking-widest text-text-muted"
              >
                {t.ratings.commentLabel}
              </label>
              <textarea
                id="rating-comment"
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                maxLength={RATING_COMMENT_MAX}
                rows={3}
                placeholder={t.ratings.commentPlaceholder}
                aria-describedby="rating-comment-hint"
                className="w-full resize-none rounded-lg border border-border-strong bg-bg-page px-3 py-2.5 text-sm leading-relaxed text-white placeholder:text-text-muted/60 focus:border-brand focus:outline-none"
              />
              <div className="flex justify-between gap-4 text-[11px] text-text-muted">
                <p id="rating-comment-hint">{t.ratings.commentHint}</p>
                <span className="shrink-0">
                  {comment.length}/{RATING_COMMENT_MAX}
                </span>
              </div>
            </div>
          </>
        )}

        {error && (
          <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
            {error}
          </p>
        )}

        {/* ReportForm brings its own Cancel / Submit, so the queue footer
            steps aside while a report is being written. */}
        {!reporting && (
          <div className="flex items-center justify-between gap-4 border-t border-border-subtle pt-4">
            <span className="text-xs text-text-muted">
              {index + 1} / {teammates.length}
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => commit(true)}
                disabled={saving}
                className="text-xs font-semibold text-text-muted transition-colors hover:text-white disabled:opacity-40"
              >
                {t.lobby.skip}
              </button>
              <button
                type="button"
                onClick={() => commit()}
                disabled={stars === 0 || (needsReason && !reason) || saving}
                className="flex h-10 items-center justify-center rounded-lg bg-brand px-6 text-xs font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {saving ? t.lobby.saving : isLast ? t.lobby.finish : t.lobby.next}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
