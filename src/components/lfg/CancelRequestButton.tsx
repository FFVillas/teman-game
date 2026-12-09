"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { leaveLobby, lobbyErrorText } from "@/lib/lobbies";
import { useNotifications } from "@/contexts/NotificationContext";
import ConfirmDialog from "@/components/lobby/ConfirmDialog";
import { useT } from "@/i18n/client";
import { formatNodes } from "@/i18n/nodes";
import type { Dictionary } from "@/i18n/dictionaries/en";

/**
 * Takes back a join request straight from the LFG card. Asks in a pop-up
 * first, the same one the lobby page's "Cancel request" opens.
 */
export default function CancelRequestButton({
  lobbyId,
  lobbyName,
}: {
  lobbyId: string;
  lobbyName?: string;
}) {
  const t = useT();
  const router = useRouter();
  const { toast } = useNotifications();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function withdraw() {
    setBusy(true);
    const failure = await leaveLobby(createClient(), lobbyId);
    setBusy(false);
    setOpen(false);
    if (failure) {
      toast({
        tone: "danger",
        title: t.lfg.cancelRequestFailed,
        body: lobbyErrorText(t, failure),
      });
      return;
    }
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title={t.lfg.cancelRequestTitle}
        className="flex h-6 items-center justify-center rounded-md border border-white/15 px-2 text-xs font-bold text-text-muted transition-colors hover:border-danger hover:text-danger"
      >
        {t.lfg.cancelRequest}
      </button>
      {open && (
        <WithdrawDialog
          lobbyName={lobbyName}
          busy={busy}
          onConfirm={withdraw}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

/** The one wording for taking back a join request, on the card and the lobby page. */
export function WithdrawDialog({
  lobbyName,
  busy,
  onConfirm,
  onClose,
}: {
  lobbyName?: string;
  busy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const t = useT();
  return (
    <ConfirmDialog
      title={t.lfg.withdrawTitle}
      body={bodyFor(t, lobbyName)}
      confirmLabel={t.lfg.cancelRequestAction}
      cancelLabel={t.lfg.keepIt}
      busy={busy}
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
}

/**
 * The lobby's name is bolded inside the sentence, so it can't be one string
 * by the time it reaches the DOM — `formatNodes` drops the element into the
 * placeholder instead of the sentence being joined with `+`.
 */
function bodyFor(t: Dictionary, lobbyName?: string) {
  return formatNodes(t.lfg.withdrawBody, {
    lobby: lobbyName ? (
      <b className="text-white">{lobbyName}</b>
    ) : (
      t.lfg.thisLobby
    ),
  });
}
