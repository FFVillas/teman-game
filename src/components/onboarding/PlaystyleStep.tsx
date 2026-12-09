"use client";

import {
  personalityTagOptions,
  type PersonalityTag,
} from "@/data/player-profiles";
import { MAX_PERSONALITY_TAGS } from "@/data/profile-options";
import { useT } from "@/i18n/client";
import { format } from "@/i18n/format";

interface PlaystyleStepProps {
  /** null until the player picks — nothing is pre-selected on their behalf. */
  playstyle: number | null;
  onPlaystyleChange: (value: number) => void;
  tags: readonly PersonalityTag[];
  onToggleTag: (tag: PersonalityTag) => void;
}

const playstyleScale = [1, 2, 3, 4, 5];

export default function PlaystyleStep({
  playstyle,
  onPlaystyleChange,
  tags,
  onToggleTag,
}: PlaystyleStepProps) {
  const t = useT();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-bold text-white">
          {t.onboarding.playstyleTitle}
        </h2>
        <p className="text-sm text-text-muted">
          {t.onboarding.playstyleDescription}
        </p>
      </div>

      <div className="flex flex-col gap-2.5">
        <span className="text-xs font-bold uppercase tracking-wider text-text-muted">
          {t.onboarding.playstyleLabel}
        </span>
        <div className="flex items-center gap-2">
          {playstyleScale.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => onPlaystyleChange(value)}
              aria-pressed={playstyle === value}
              className={`flex h-11 flex-1 items-center justify-center rounded-lg border text-sm font-bold transition-colors ${
                playstyle === value
                  ? "border-brand bg-brand text-white"
                  : "border-border-strong text-text-muted hover:border-white/30 hover:text-white"
              }`}
            >
              {value}
            </button>
          ))}
        </div>
        <div className="flex justify-between text-[11px] text-text-muted">
          <span>{t.onboarding.veryCasual}</span>
          <span>{t.onboarding.veryCompetitive}</span>
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        <span className="text-xs font-bold uppercase tracking-wider text-text-muted">
          {t.onboarding.tagsLabel}
        </span>
        <div className="flex flex-wrap gap-2">
          {personalityTagOptions.map((tag) => {
            const isSelected = tags.includes(tag);
            const isLocked = !isSelected && tags.length >= MAX_PERSONALITY_TAGS;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => onToggleTag(tag)}
                aria-pressed={isSelected}
                disabled={isLocked}
                className={`rounded-full border px-4 py-1.5 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                  isSelected
                    ? "border-brand text-brand"
                    : "border-border-strong text-text-muted hover:border-white/30"
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-text-muted">
          {format(t.onboarding.tagsHint, {
            max: MAX_PERSONALITY_TAGS,
            count: tags.length,
          })}
        </p>
      </div>
    </div>
  );
}
