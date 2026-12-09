"use client";

import Link from "next/link";
import { EmptyState } from "@/components/EmptyState";
import UserAvatar from "@/components/UserAvatar";
import { profileHrefFor } from "@/data/profile-lookup";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { CURRENT_USER_ID, type Conversation } from "@/data/lfg-messages";
import { useT } from "@/i18n/client";
import { format } from "@/i18n/format";

interface MessageThreadProps {
  conversation: Conversation | null;
  onSend: (body: string) => void;
  /** Sender id that marks a message as the viewer's own. */
  currentUserId?: string;
  /** Returns to the conversation list on a phone; absent from sm up. */
  onBack?: () => void;
}

/**
 * Only rendered below sm, where the list is swapped out for the thread.
 * Shared with LobbyChatThread so both headers get the same control.
 */
export function BackToList({ onBack }: { onBack?: () => void }) {
  const t = useT();
  if (!onBack) return null;
  return (
    <button
      type="button"
      onClick={onBack}
      aria-label={t.messages.backToConversations}
      className="-ml-1 flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-white/5 sm:hidden"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
      <img src="/icons/lfg-back-arrow.svg" alt="" className="size-4 opacity-70" />
    </button>
  );
}

export default function MessageThread({
  conversation,
  onSend,
  currentUserId = CURRENT_USER_ID,
  onBack,
}: MessageThreadProps) {
  const t = useT();
  const [draft, setDraft] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();
  // Messages need an account; until the session has loaded, a neutral "You".
  const currentUser = user ?? { name: t.messages.you, avatar: "" };

  // Scroll the message list itself, the same way LobbyChat does.
  //
  // This used to call `scrollIntoView` on a sentinel at the end of the list,
  // and `scrollIntoView` scrolls *every* scrollable ancestor — the window
  // included. `/messages` sizes its main to `calc(100dvh-60px)` with the
  // footer below it, so the document does scroll: once the thread had enough
  // messages to overflow (about three), every new one dragged the window down
  // and took the composer off the bottom of the screen with it.
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [conversation?.id, conversation?.messages.length]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const body = draft.trim();
    if (!body) return;
    onSend(body);
    setDraft("");
  }

  if (!conversation) {
    return (
      <div className="flex min-h-0 min-w-0 flex-1 flex-col p-6">
        {/* The thread pane only, not the list beside it: two mascots on one
            screen would be one too many, and this is the bigger surface. */}
        <EmptyState
          fill
          mascot="chat"
          title={t.messages.selectConversation}
          description={t.messages.pickAChat}
        />
      </div>
    );
  }

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex items-center gap-3 border-b border-border-default px-4 py-3 sm:px-6 sm:py-4">
        <BackToList onBack={onBack} />
        {/* The person you're talking to opens their profile. */}
        <Link
          href={profileHrefFor(conversation.participant.name)}
          className="group flex min-w-0 items-center gap-3"
        >
          <UserAvatar
            src={conversation.participant.avatar}
            name={conversation.participant.name}
            className="size-9"
            textClassName="text-xs"
          />
          <span className="truncate text-sm font-bold text-white transition-colors group-hover:text-brand">
            {conversation.participant.name}
          </span>
        </Link>
      </div>

      <div
        ref={listRef}
        className="flex flex-1 flex-col gap-3 overflow-y-auto p-4 sm:p-6"
      >
        {conversation.messages.length === 0 && (
          <EmptyState
            fill
            icon="/icons/nav-chat.svg"
            title={t.messages.noMessagesYet}
            description={`Say hi to ${conversation.participant.name}.`}
          />
        )}

        {conversation.messages.map((message) => {
          const isMine = message.senderId === currentUserId;

          return (
            <div
              key={message.id}
              className={`flex items-end gap-2 ${isMine ? "flex-row-reverse" : ""}`}
            >
              <Link
                href={isMine ? "/profile/me" : profileHrefFor(conversation.participant.name)}
                aria-label={
                  isMine
                    ? t.messages.yourProfile
                    : format(t.messages.profileOf, {
                        name: conversation.participant.name,
                      })
                }
                className="shrink-0"
              >
                <UserAvatar
                  src={isMine ? currentUser.avatar : conversation.participant.avatar}
                  name={isMine ? currentUser.name : conversation.participant.name}
                  className="size-7"
                  textClassName="text-[10px]"
                />
              </Link>
              <div
                className={`flex max-w-[78%] flex-col gap-1 ${isMine ? "items-end" : ""}`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-white">
                    {isMine ? t.messages.you : conversation.participant.name}
                  </span>
                  <span className="text-[10px] text-text-muted">
                    {message.sentAt}
                  </span>
                </div>
                <p
                  className={`rounded-xl px-3 py-2 text-xs leading-relaxed ${
                    isMine
                      ? "bg-brand text-white"
                      : "bg-bg-page text-text-subtle"
                  }`}
                >
                  {message.body}
                </p>
              </div>
            </div>
          );
        })}

      </div>

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-border-subtle p-4"
      >
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={format(t.messages.messagePlayer, {
            name: conversation.participant.name,
          })}
          aria-label={format(t.messages.messagePlayer, {
            name: conversation.participant.name,
          })}
          className="h-10 flex-1 rounded-lg border border-border-strong bg-bg-page px-3 text-xs text-white placeholder:text-text-muted focus:outline-none focus:ring-1 focus:ring-brand"
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          className="flex h-10 items-center justify-center rounded-lg bg-brand px-4 text-xs font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {t.messages.send}
        </button>
      </form>
    </div>
  );
}
