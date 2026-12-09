"use client";

import { EmptyState } from "@/components/EmptyState";
import UserAvatar from "@/components/UserAvatar";
import { useState } from "react";
import { CURRENT_USER_ID, unreadCountFor, type Conversation } from "@/data/lfg-messages";
import { useT } from "@/i18n/client";
import { coverPosition } from "@/data/lfg-covers";

/** A lobby you're in, listed alongside DMs. Keyed as `lobby:<id>`. */
export interface LobbyChatEntry {
  key: string;
  name: string;
  cover: string;
  /** Its latest line, already worded ("You: gg", "chat1: ready?"). */
  preview: string;
}

interface ConversationListProps {
  conversations: Conversation[];
  lobbyChats?: LobbyChatEntry[];
  activeId: string | null;
  onSelect: (id: string) => void;
  /**
   * Below sm the page is master-detail, so the list steps aside while a
   * thread is open. From sm up both panes show and this is ignored.
   */
  hiddenOnMobile?: boolean;
}

function SectionLabel({ children }: { children: string }) {
  return (
    <span className="px-2.5 pb-1 pt-3 text-[10px] font-bold uppercase tracking-widest text-text-muted first:pt-0">
      {children}
    </span>
  );
}

export default function ConversationList({
  conversations,
  lobbyChats = [],
  activeId,
  onSelect,
  hiddenOnMobile = false,
}: ConversationListProps) {
  const t = useT();
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();

  const filtered = conversations.filter((conversation) =>
    conversation.participant.name.toLowerCase().includes(needle),
  );
  const filteredLobbies = lobbyChats.filter((entry) =>
    entry.name.toLowerCase().includes(needle),
  );

  return (
    <aside
      className={`${
        hiddenOnMobile ? "hidden" : "flex"
      } min-h-0 w-full shrink-0 flex-col border-border-default sm:flex sm:w-[280px] sm:border-r`}
    >
      <div className="flex flex-col gap-4 p-6 pb-4">
        <h1 className="text-2xl font-extrabold text-white">{t.messages.title}</h1>

        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
          <img
            src="/icons/lfg-search.svg"
            alt=""
            className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 opacity-60"
          />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t.messages.searchChats}
            aria-label={t.messages.searchConversations}
            className="h-10 w-full rounded-lg border border-border-default bg-bg-page pl-9 pr-3 text-xs text-white placeholder:text-text-muted focus:outline-none focus:ring-1 focus:ring-brand"
          />
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3 pb-4">
        {filtered.length === 0 && filteredLobbies.length === 0 && (
          <EmptyState
            fill
            size="sm"
            icon="/icons/nav-chat.svg"
            title={
              conversations.length === 0 && lobbyChats.length === 0
                ? t.messages.noConversationsYet
                : t.messages.noResults
            }
            description={
              conversations.length === 0 && lobbyChats.length === 0
                ? t.messages.startOneHint
                : `Nothing found for "${query}".`
            }
          />
        )}

        {/* Lobby group chats sit on top: they're temporary and time-bound,
            so they're what you most likely came here for. They drop off this
            list the moment the lobby ends. */}
        {filteredLobbies.length > 0 && <SectionLabel>{t.messages.lobbyChats}</SectionLabel>}
        {filteredLobbies.map(({ key, name, cover, preview }) => {
          const active = key === activeId;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelect(key)}
              aria-current={active}
              className={`flex items-center gap-2.5 rounded-xl p-2.5 text-left transition-colors ${
                active ? "bg-white/10" : "hover:bg-white/5"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- small cover thumbnail, no benefit from next/image optimization */}
              <img
                src={cover}
                alt=""
                className="size-9 shrink-0 rounded-lg object-cover"
                style={{ objectPosition: coverPosition(cover) }}
              />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[13px] font-bold text-white">
                  {name}
                </span>
                <span className="truncate text-[11px] text-text-muted">
                  {preview}
                </span>
              </div>
            </button>
          );
        })}

        {filteredLobbies.length > 0 && filtered.length > 0 && (
          <SectionLabel>{t.messages.directMessages}</SectionLabel>
        )}

        {filtered.map((conversation) => {
          const lastMessage =
            conversation.messages[conversation.messages.length - 1];
          const unread = unreadCountFor(conversation);
          const active = conversation.id === activeId;

          return (
            <button
              key={conversation.id}
              type="button"
              onClick={() => onSelect(conversation.id)}
              aria-current={active}
              className={`flex items-center gap-2.5 rounded-xl p-2.5 text-left transition-colors ${
                active ? "bg-white/10" : "hover:bg-white/5"
              }`}
            >
              <UserAvatar
                src={conversation.participant.avatar}
                name={conversation.participant.name}
                className="size-9"
                textClassName="text-xs"
              />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[13px] font-bold text-white">
                  {conversation.participant.name}
                </span>
                <span
                  className={`truncate text-[11px] ${
                    unread > 0 ? "text-text-subtle" : "text-text-muted"
                  }`}
                >
                  {lastMessage
                    ? `${lastMessage.senderId === CURRENT_USER_ID ? t.messages.youPrefix : ""}${lastMessage.body}`
                    : t.messages.sayHi}
                </span>
              </div>
              {unread > 0 && (
                <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-md bg-brand px-1 text-[11px] font-bold text-white">
                  {unread}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </aside>
  );
}
