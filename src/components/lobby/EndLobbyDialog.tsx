"use client";

import { useEffect, useState } from "react";
import ConfirmDialog from "./ConfirmDialog";
import { useT } from "@/i18n/client";
import { format } from "@/i18n/format";
import { formatNodes } from "@/i18n/nodes";

/**
 * Pop-up before the leader closes or ends a lobby. Ending is final for
 * everyone (the chat closes, nobody can join), and ending one that ran under
 * the minimum (`minLobbyMinutes`: `app_setting`, the same row `can_review`
 * reads; 15 in production, 5 in the study) also means no one can rate anyone — the database refuses it, and
 * finding that out only on the rating screen is too late. So the dialog says
 * so, and how long is left, while the leader can still wait.
 */
export default function EndLobbyDialog({
  started,
  startedAt,
  minLobbyMinutes,
  busy,
  onConfirm,
  onClose,
}: {
  started: boolean;
  startedAt?: string | null;
  minLobbyMinutes: number;
  busy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const t = useT();
  // Ticks so the "x minutes left" line stays right while the dialog is open.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, []);

  const minPlayMs = minLobbyMinutes * 60_000;
  const playedMs = started && startedAt ? now - new Date(startedAt).getTime() : null;
  const tooShort = playedMs !== null && playedMs < minPlayMs;
  const minutesLeft =
    playedMs !== null ? Math.max(1, Math.ceil((minPlayMs - playedMs) / 60_000)) : 0;

  return (
    <ConfirmDialog
      title={started ? t.lobby.endForEveryone : t.lobby.closeForEveryone}
      body={
        started
          ? t.lobby.endLobbyBody
          : t.lobby.closeLobbyBody
      }
      confirmLabel={
        tooShort
          ? t.lobby.endAnyway
          : started
            ? t.lobby.endLobby
            : t.lobby.closeLobby
      }
      cancelLabel={tooShort ? t.lobby.keepPlaying : undefined}
      busy={busy}
      onConfirm={onConfirm}
      onClose={onClose}
    >
      {tooShort && (
        <div
          role="alert"
          className="flex flex-col gap-1 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3"
        >
          <p className="text-xs font-bold text-warning">
            {format(t.lobby.ratingsOpenAfter, { minutes: minLobbyMinutes })}
          </p>
          <p className="text-xs leading-relaxed text-text-subtle">
            {formatNodes(t.lobby.waitLonger, {
              minutes: (
                <span className="font-bold text-white">
                  {format(t.lobby.moreMinutes, { count: minutesLeft })}
                </span>
              ),
            })}
          </p>
        </div>
      )}
    </ConfirmDialog>
  );
}
