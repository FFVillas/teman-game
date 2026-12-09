"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { systemMessageText } from "@/data/lfg-lobby";
import { useSearchParams } from "next/navigation";
import ConversationList, { type LobbyChatEntry } from "./ConversationList";
import MessageThread from "./MessageThread";
import LobbyChatThread from "./LobbyChatThread";
import { EmptyState } from "@/components/EmptyState";
import { useAuth } from "@/contexts/AuthContext";
import { useNotifications } from "@/contexts/NotificationContext";
import { createClient } from "@/lib/supabase/client";
import { fetchMyLobbyChats, type MyLobbyChat } from "@/lib/lobby-chat";
import { CURRENT_USER_ID, type Conversation } from "@/data/lfg-messages";
import { useRealtimeInserts } from "@/lib/realtime";
import {
  fetchConversations,
  fetchThread,
  findMessageTarget,
  markThreadRead,
  sendDirectMessage,
} from "@/lib/direct-messages";
import { useLocale, useT } from "@/i18n/client";
import { format } from "@/i18n/format";

/**
 * Direct messages come from `direct_messages` and lobby chats from
 * `lobby_messages`: two tables, one list, because to the player they are both
 * "a conversation".
 */
export default function MessagesView() {
  const t = useT();
  const locale = useLocale();
  const searchParams = useSearchParams();
  const { user, isReady } = useAuth();
  const { toast } = useNotifications();
  const meId = user?.role === "player" ? user.id : null;

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  // Read inside the realtime callback, which is created once per
  // subscription and would otherwise capture a stale `activeId`.
  const activeIdRef = useRef<string | null>(null);
  /** Set when ?user= points at somebody who isn't a real account. */
  const [missingTarget, setMissingTarget] = useState<string | null>(null);
  /**
   * Below sm the list and the thread can't sit side by side, so the page is
   * master-detail: the list, then the thread with a back button. From sm up
   * this is ignored and both panes show at once.
   *
   * A deep link (?user= / ?lobby=) asked for one conversation, so it opens
   * straight onto the thread.
   */
  const [threadOpenOnMobile, setThreadOpenOnMobile] = useState(
    () => searchParams.has("user") || searchParams.has("lobby"),
  );

  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  const lobbyParam = searchParams.get("lobby");
  const userParam = searchParams.get("user");
  const nameParam = searchParams.get("name");

  useEffect(() => {
    if (!isReady) return;
    let cancelled = false;

    async function load() {
      if (!meId) {
        if (!cancelled) setConversations([]);
        return;
      }

      const supabase = createClient();
      const threads = await fetchConversations(supabase, meId, locale);
      if (cancelled) return;

      let list = threads;
      let open = lobbyParam ? `lobby:${lobbyParam}` : (threads[0]?.id ?? null);

      // "Message" buttons link here as ?user=<username>. If there's no
      // conversation yet, start an empty one so the first message has
      // somewhere to go.
      if (userParam) {
        // The link carries either a profile id (social rows) or a username
        // (profile page), so match on both.
        const existing = threads.find(
          (thread) =>
            thread.participant.id === userParam ||
            thread.participant.name.toLowerCase() === userParam.toLowerCase(),
        );
        if (existing) {
          open = existing.id;
        } else {
          const target = await findMessageTarget(supabase, userParam);
          if (cancelled) return;
          if (target) {
            const fresh: Conversation = {
              id: `dm:${target.id}`,
              participant: target,
              messages: [],
            };
            list = [fresh, ...threads];
            open = fresh.id;
          } else {
            // Sample rows link to people with no account behind them. Show
            // the display name from the link, never a raw id.
            setMissingTarget(nameParam ?? userParam);
          }
        }
      }

      // Load the opened thread here rather than in a follow-up effect: the
      // list only carries each conversation's latest message, and opening
      // one also marks it read.
      if (open?.startsWith("dm:")) {
        const partnerId = open.slice(3);
        const [messages] = await Promise.all([
          fetchThread(supabase, meId, partnerId, locale),
          markThreadRead(supabase, meId, partnerId),
        ]);
        if (cancelled) return;
        list = list.map((conversation) =>
          conversation.id === open
            ? {
                ...conversation,
                messages: messages.map((message) => ({ ...message, read: true })),
              }
            : conversation,
        );
      }

      setConversations(list);
      setActiveId(open);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [isReady, meId, userParam, nameParam, lobbyParam, locale]);

  // Lobby group chats you're part of (as leader or accepted member), for as
  // long as the lobby is open. A pending application doesn't count, and an
  // ended lobby's chat drops off this list, not just the lobby page.
  const [lobbyChatList, setLobbyChatList] = useState<MyLobbyChat[]>([]);
  const refreshLobbyChats = useCallback(() => {
    const next = meId
      ? fetchMyLobbyChats(createClient(), meId)
      : Promise.resolve<MyLobbyChat[]>([]);
    next.then(setLobbyChatList);
  }, [meId]);

  useEffect(() => {
    if (isReady) refreshLobbyChats();
  }, [isReady, refreshLobbyChats]);

  // A line landing in any lobby you can read updates its preview here. The
  // open chat shows its own messages; this keeps the list beside it current.
  useRealtimeInserts<{ id: string }>({
    table: "lobby_messages",
    enabled: Boolean(meId),
    onInsert: () => refreshLobbyChats(),
  });

  const lobbyChats = useMemo<LobbyChatEntry[]>(
    () =>
      lobbyChatList.map((chat) => ({
        key: `lobby:${chat.lobbyId}`,
        name: chat.name,
        cover: chat.cover,
        preview: !chat.last
          ? t.messages.noMessagesYet
          : chat.last.kind === "system"
            ? systemMessageText(t, chat.last)
            : chat.last.mine
              ? `${t.messages.youPrefix}${chat.last.body}`
              : format(t.messages.senderLine, {
                  name: chat.last.senderName ?? t.messages.someone,
                  body: chat.last.body,
                }),
      })),
    [lobbyChatList, t],
  );

  // Incoming messages only: your own sends are already on screen, so there
  // is nothing to listen for there.
  useRealtimeInserts<{ id: string; sender_id: string }>({
    table: "direct_messages",
    filter: meId ? `receiver_id=eq.${meId}` : undefined,
    enabled: Boolean(meId),
    onInsert: (row) => {
      if (!meId) return;
      const conversationId = `dm:${row.sender_id}`;
      const supabase = createClient();

      // Re-read rather than patching the row in: the sender may be someone
      // with no conversation yet, and this keeps one code path for both.
      fetchConversations(supabase, meId, locale).then(async (threads) => {
        let next = threads;
        if (activeIdRef.current === conversationId) {
          const [messages] = await Promise.all([
            fetchThread(supabase, meId, row.sender_id, locale),
            markThreadRead(supabase, meId, row.sender_id),
          ]);
          next = threads.map((thread) =>
            thread.id === conversationId
              ? {
                  ...thread,
                  messages: messages.map((m) => ({ ...m, read: true })),
                }
              : thread,
          );
        }
        setConversations(next);
      });
    },
  });

  const active = conversations.find((c) => c.id === activeId) ?? null;
  const activeLobbyChat = lobbyChatList.find(
    (chat) => `lobby:${chat.lobbyId}` === activeId,
  );

  const handleSelect = useCallback(
    async (id: string) => {
      setActiveId(id);
      setThreadOpenOnMobile(true);
      if (!meId || !id.startsWith("dm:")) return;

      const partnerId = id.slice(3);
      const supabase = createClient();
      // Opening a conversation reads it; load the full thread at the same
      // time, since the list only carries the latest message.
      const [messages] = await Promise.all([
        fetchThread(supabase, meId, partnerId, locale),
        markThreadRead(supabase, meId, partnerId),
      ]);
      setConversations((prev) =>
        prev.map((conversation) =>
          conversation.id === id
            ? {
                ...conversation,
                messages: messages.map((message) => ({ ...message, read: true })),
              }
            : conversation,
        ),
      );
    },
    [meId, locale],
  );

  async function handleSend(body: string) {
    if (!active || !meId) return;
    const partnerId = active.participant.id;

    const sent = await sendDirectMessage(createClient(), meId, partnerId, body, locale);
    if (!sent) {
      // Silence here would look like the message was sent — the draft is
      // already cleared by the composer.
      toast({
        tone: "danger",
        title: t.messages.messageNotSent,
        body: t.messages.checkConnection,
      });
      return;
    }

    setConversations((prev) =>
      prev.map((conversation) =>
        conversation.id === active.id
          ? { ...conversation, messages: [...conversation.messages, sent] }
          : conversation,
      ),
    );
  }

  if (isReady && !meId) {
    return (
      <div className="flex flex-1 flex-col p-6">
        <EmptyState
          fill
          icon="/icons/nav-chat.svg"
          title={t.messages.logInToSeeMessages}
          description={t.messages.privateHint}
          action={{ label: t.messages.logIn, href: "/login?next=%2Fmessages" }}
        />
      </div>
    );
  }

  return (
    <>
      <ConversationList
        conversations={conversations}
        lobbyChats={lobbyChats}
        activeId={activeId}
        onSelect={handleSelect}
        hiddenOnMobile={threadOpenOnMobile}
      />
      <div
        className={`${
          threadOpenOnMobile ? "flex" : "hidden"
        } min-h-0 min-w-0 flex-1 flex-col sm:flex`}
      >
        {activeLobbyChat && meId ? (
          <LobbyChatThread
            chat={activeLobbyChat}
            meId={meId}
            onBack={() => setThreadOpenOnMobile(false)}
          />
        ) : missingTarget && !active ? (
          <div className="flex min-h-0 min-w-0 flex-1 flex-col p-6">
            <EmptyState
              fill
              icon="/icons/nav-chat.svg"
              title={format(t.messages.noAccountFor, { name: missingTarget })}
              description={t.messages.noSuchPlayer}
            />
          </div>
        ) : (
          <MessageThread
            conversation={active}
            onSend={handleSend}
            currentUserId={CURRENT_USER_ID}
            onBack={() => setThreadOpenOnMobile(false)}
          />
        )}
      </div>
    </>
  );
}
