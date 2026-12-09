"use client";

import { useState, type FormEvent } from "react";
import {
  MIN_ADMIN_NOTE_LENGTH,
  reportReasons,
  suspensionDurations,
  type AdminPlayer,
  type SanctionType,
} from "@/data/admin-moderation";
import { useAdminData } from "@/contexts/AdminDataContext";
import {
  describeSanction,
  suggestedSanction,
  suggestionReasonText,
} from "@/lib/admin";
import { AdminModal, NoteField } from "./AdminModal";
import { Avatar, adminButton, adminFieldClass } from "./AdminUi";
import { useT } from "@/i18n/client";
import { format } from "@/i18n/format";
import type { Dictionary } from "@/i18n/dictionaries/en";

const sanctionTypes: {
  type: SanctionType;
  labelKey: keyof Dictionary["admin"];
  hintKey: keyof Dictionary["admin"];
}[] = [
  { type: "warning", labelKey: "sanctionWarning", hintKey: "recordedNoRestriction" },
  { type: "suspension", labelKey: "sanctionSuspension", hintKey: "cantLogIn" },
];

interface SanctionModalProps {
  player: AdminPlayer;
  /** Reports this decision closes. Empty when acting from the player record. */
  reportIds: string[];
  defaultReason?: string;
  onClose: () => void;
  onIssued?: () => void;
}

export default function SanctionModal({
  player,
  reportIds,
  defaultReason,
  onClose,
  onIssued,
}: SanctionModalProps) {
  const t = useT();
  const { sanctions, issueSanction } = useAdminData();
  const suggestion = suggestedSanction(player.id, sanctions);

  const [type, setType] = useState<SanctionType>(suggestion.type);
  const [durationDays, setDurationDays] = useState<number>(
    suggestion.durationDays ?? 7
  );
  const [reason, setReason] = useState(
    defaultReason ?? reportReasons[0].value,
  );
  const [note, setNote] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const dayWord = durationDays === 1 ? t.admin.day : t.admin.days;
  const confirmLabel =
    type === "warning"
      ? t.admin.issueWarning
      : type === "suspension"
        ? format(t.admin.suspendFor, { count: durationDays, dayWord })
        : t.admin.banPermanently;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setAttempted(true);
    if (note.trim().length < MIN_ADMIN_NOTE_LENGTH || saving) return;

    setSaving(true);
    setFailure(null);
    const error = await issueSanction({
      playerId: player.id,
      type,
      durationDays: type === "suspension" ? durationDays : undefined,
      reason,
      note: note.trim(),
      reportIds,
    });
    setSaving(false);
    if (error) {
      setFailure(error);
      return;
    }
    onIssued?.();
    onClose();
  }

  return (
    <AdminModal
      title={t.admin.takeAction}
      description={
        reportIds.length === 0
          ? format(t.admin.issuedDirectly, { name: player.username })
          : reportIds.length === 1
            ? format(t.admin.closesReportsOne, { name: player.username })
            : format(t.admin.closesReports, {
                count: reportIds.length,
                name: player.username,
              })
      }
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        <div className="flex items-center gap-3 rounded-xl border border-border-default bg-bg-page px-3 py-2.5">
          <Avatar src={player.avatar} name={player.username} />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-xs font-bold text-white">
              {player.username}
            </span>
            <span className="text-[11px] text-text-muted">
              {format(t.admin.suggested, {
                sanction: describeSanction(t, suggestion),
                because: suggestionReasonText(t, suggestion.because),
              })}
            </span>
          </div>
        </div>

        <fieldset className="flex flex-col gap-1.5">
          <legend className="pb-1.5 text-[11px] font-bold uppercase tracking-widest text-text-muted">
            {t.admin.sanction}
          </legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {sanctionTypes.map((option) => {
              const selected = option.type === type;
              return (
                <button
                  key={option.type}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setType(option.type)}
                  className={`flex flex-col items-start gap-0.5 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                    selected
                      ? "border-brand/60 bg-brand/10"
                      : "border-border-default hover:border-border-strong"
                  }`}
                >
                  <span
                    className={`text-xs font-bold ${
                      selected ? "text-white" : "text-text-subtle"
                    }`}
                  >
                    {t.admin[option.labelKey]}
                  </span>
                  <span className="text-[10px] text-text-muted">{t.admin[option.hintKey]}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {type === "suspension" && (
          <fieldset className="flex flex-col gap-1.5">
            <legend className="pb-1.5 text-[11px] font-bold uppercase tracking-widest text-text-muted">
              {t.admin.duration}
            </legend>
            <div className="flex flex-wrap gap-1.5">
              {suspensionDurations.map((days) => {
                const selected = days === durationDays;
                return (
                  <button
                    key={days}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setDurationDays(days)}
                    className={`flex h-8 items-center rounded-lg border px-3 text-xs font-semibold transition-colors ${
                      selected
                        ? "border-brand/60 bg-brand/10 text-white"
                        : "border-border-default text-text-muted hover:text-white"
                    }`}
                  >
                    {format(t.admin.dayCount, {
                      count: days,
                      dayWord: days === 1 ? t.admin.day : t.admin.days,
                    })}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        <label className="flex flex-col gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-widest text-text-muted">
            {t.admin.ruleBroken}
          </span>
          <div className="relative">
            <select
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className={`${adminFieldClass} h-10 appearance-none pr-9`}
            >
              {reportReasons.map((option) => (
                <option key={option.value} value={option.value}>
                  {t.lobby[option.labelKey]}
                </option>
              ))}
            </select>
            {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
            <img
              src="/icons/lfg-select-chevron.svg"
              alt=""
              className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 opacity-50"
            />
          </div>
          <span className="text-[11px] text-text-muted">
            {t.admin.playerSeesRule}
          </span>
        </label>

        <NoteField
          label={t.admin.internalNote}
          value={note}
          onChange={setNote}
          placeholder={t.admin.notePlaceholder}
          hint={t.admin.onlyAdminsSee}
          showError={attempted}
        />

        {failure && <p className="text-[11px] text-danger">{failure}</p>}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={adminButton.secondary}>
            {t.common.cancel}
          </button>
          <button
            type="submit"
            disabled={saving}
            className={adminButton.primary}
          >
            {saving ? t.admin.saving : confirmLabel}
          </button>
        </div>
      </form>
    </AdminModal>
  );
}
