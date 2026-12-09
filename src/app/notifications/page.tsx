import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BackLink from "@/components/BackLink";
import NotificationList from "@/components/notifications/NotificationList";
import { getDictionary } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return {
    title: t.meta.notificationsTitle,
    description: t.meta.notificationsDesc,
  };
}

export default function NotificationsPage() {
  return (
    <>
      <Navbar />
      <main className="flex flex-1 flex-col">
        <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-4 px-6 py-10">
          {/* Reachable from the bell icon on any page, so "back" should
              return there rather than to a fixed destination. */}
          <BackLink label="Back" href="/lfg/valorant" />
          <NotificationList />
        </div>
      </main>
      <Footer />
    </>
  );
}
