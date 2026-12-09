"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "./Logo";
import UserMenu from "./UserMenu";
import { navLinks } from "@/data/nav-links";
import { useAuth } from "@/contexts/AuthContext";
import NavAuthButtons from "./NavAuthButtons";
import NotificationBell from "./NotificationBell";
import MobileNavMenu from "./MobileNavMenu";
import { createClient } from "@/lib/supabase/client";
import { fetchUnreadMessageCount } from "@/lib/direct-messages";
import { fetchMyCurrentLobby } from "@/lib/lobbies";
import { useRealtimeChanges, useRealtimeInserts } from "@/lib/realtime";
import { useT } from "@/i18n/client";
import { format } from "@/i18n/format";

export default function Navbar() {
  const { user, isAdmin } = useAuth();
  const t = useT();
  // Staff accounts don't play, so player-only controls are hidden for them.
  const isPlayer = Boolean(user) && !isAdmin;
  // Unread DMs, read once per page load — same freshness as the bell.
  // TODO: a Supabase realtime subscription would make both live.
  const [unreadMessages, setUnreadMessages] = useState(0);
  const playerId = isPlayer ? user!.id : null;

  // The live lobby you're in, if any, so there's a way back from every page.
  // Read again when you change page (joining, leaving or ending a lobby all
  // happen on a page), so it follows you without a subscription.
  const pathname = usePathname();
  const [myLobby, setMyLobby] = useState<{ id: string; name: string; game: string } | null>(
    null
  );
  useEffect(() => {
    let cancelled = false;
    const lookup = playerId
      ? fetchMyCurrentLobby(createClient(), playerId)
      : Promise.resolve(null);
    lookup.then((value) => {
      if (!cancelled) setMyLobby(value);
    });
    return () => {
      cancelled = true;
    };
  }, [playerId, pathname]);

  useEffect(() => {
    let cancelled = false;
    const count = playerId
      ? fetchUnreadMessageCount(createClient(), playerId)
      : Promise.resolve(0);
    count.then((value) => {
      if (!cancelled) setUnreadMessages(value);
    });
    return () => {
      cancelled = true;
    };
  }, [playerId]);

  // Keeps the badge honest while the tab is open.
  useRealtimeInserts<{ id: string }>({
    table: "direct_messages",
    filter: playerId ? `receiver_id=eq.${playerId}` : undefined,
    enabled: Boolean(playerId),
    onInsert: () => setUnreadMessages((count) => count + 1),
  });

  const hideFloatingLobby = Boolean(
    myLobby &&
      (pathname.startsWith(`/lfg/${myLobby.game}/lobby/${myLobby.id}`) ||
        pathname.startsWith("/messages"))
  );

  // Being accepted into a lobby, or yours ending, changes the chip.
  const reloadLobby = () => {
    if (!playerId) return;
    fetchMyCurrentLobby(createClient(), playerId).then(setMyLobby);
  };
  useRealtimeChanges({
    table: "applications",
    filter: playerId ? `applicant_id=eq.${playerId}` : undefined,
    enabled: Boolean(playerId),
    onChange: reloadLobby,
  });
  useRealtimeChanges({
    table: "lobby",
    filter: playerId ? `leader_id=eq.${playerId}` : undefined,
    enabled: Boolean(playerId),
    onChange: reloadLobby,
  });

  return (
    <header className="sticky top-0 z-50 flex h-[60px] w-full items-center justify-center border-b border-border-subtle bg-bg-nav px-4 sm:px-6">
      <div className="flex w-full max-w-[1440px] flex-1 items-center gap-3 lg:gap-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {/* Below lg the game links live behind this button instead. */}
          <MobileNavMenu />
          <Logo compact hideWordmarkUntilXs />

          <nav className="hidden flex-col items-start pl-5 lg:flex">
            <ul className="flex items-center gap-6">
              {navLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="group flex items-center gap-2 text-sm font-semibold text-text-muted transition-colors hover:text-white"
                  >
                    {/* Grey like the text until hovered, then the game's own
                        colours. The grey is the logo's silhouette (a mask)
                        filled with the muted text colour, so every logo lands
                        on exactly the same grey. */}
                    <span
                      aria-hidden
                      className="relative block shrink-0"
                      style={{ width: link.iconWidth, height: link.iconHeight }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
                      <img
                        src={link.icon}
                        alt=""
                        width={link.iconWidth}
                        height={link.iconHeight}
                        className="absolute inset-0 opacity-0 transition-opacity group-hover:opacity-100"
                      />
                      <span
                        className="absolute inset-0 bg-text-muted transition-opacity group-hover:opacity-0"
                        style={{
                          maskImage: `url(${link.icon})`,
                          WebkitMaskImage: `url(${link.icon})`,
                          maskRepeat: "no-repeat",
                          WebkitMaskRepeat: "no-repeat",
                          maskPosition: "center",
                          WebkitMaskPosition: "center",
                          maskSize: "contain",
                          WebkitMaskSize: "contain",
                        }}
                      />
                    </span>
                    <span>{link.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="flex flex-1 items-center justify-end gap-2 sm:gap-3">
          {/*
            Persistent way back into the lobby you're in, from any page. A
            user can only be in one live lobby at a time, so this is either
            present or absent — never a list.
          */}
          {/* From sm up it sits in the bar. On a phone the bar is already full
              (menu, logo, bell, messages, account), so there it floats at the
              bottom right instead — see below. */}
          {myLobby && (
          <Link
            href={`/lfg/${myLobby.game}/lobby/${myLobby.id}`}
            title={format(t.nav.yourLobby, { name: myLobby.name })}
            className="hidden h-8 items-center gap-2 rounded-lg border border-brand/40 bg-brand/10 px-3 transition-colors hover:border-brand/70 sm:flex"
          >
            <span className="relative flex size-2 shrink-0">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-success" />
            </span>
            <span className="hidden max-w-[130px] truncate text-xs font-bold text-white lg:block">
              {myLobby.name}
            </span>
            <span className="text-xs font-bold text-white lg:hidden">
              {t.nav.lobby}
            </span>
          </Link>
          )}

          {isPlayer && <NotificationBell />}

          {isPlayer && (
            <Link
              href="/messages"
              aria-label={
                unreadMessages > 0
                  ? format(t.nav.messagesUnread, { count: unreadMessages })
                  : t.nav.messages
              }
              className="relative flex size-8 items-center justify-center rounded-lg opacity-70 transition-opacity hover:opacity-100"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
              <img src="/icons/nav-chat.svg" alt="" className="size-[22px]" />
              {/* Sits on the bubble rather than beside it: the count belongs
                  to the icon, and tucking it in keeps the row compact. */}
              {unreadMessages > 0 && (
                <span className="absolute right-0 top-0 flex h-3.5 min-w-3.5 items-center justify-center rounded-full border border-bg-nav bg-brand px-1 text-[9px] font-bold text-white">
                  {unreadMessages}
                </span>
              )}
            </Link>
          )}

          {/* Signed out, the auth buttons carry the current page as ?next=. */}
          {user ? <UserMenu user={user} /> : <NavAuthButtons />}
        </div>
      </div>

      {/* Phone version of the lobby chip: a floating pill in the thumb's
          reach. Not on the lobby's own pages (you're already there) or in
          Messages, where it would sit on the message box. */}
      {myLobby && !hideFloatingLobby && (
        <Link
          href={`/lfg/${myLobby.game}/lobby/${myLobby.id}`}
          aria-label={format(t.nav.yourLobby, { name: myLobby.name })}
          className="fixed bottom-4 right-4 z-40 flex h-11 max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full border border-brand/50 bg-bg-nav/95 pl-3.5 pr-4 shadow-lg shadow-black/40 backdrop-blur sm:hidden"
        >
          <span className="relative flex size-2 shrink-0">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-success" />
          </span>
          <span className="truncate text-xs font-bold text-white">
            {myLobby.name}
          </span>
        </Link>
      )}
    </header>
  );
}
