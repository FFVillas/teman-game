import type { Metadata } from "next";
import AccountRestricted from "@/components/auth/AccountRestricted";
import { getDictionary } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return {
    title: t.meta.accountRestrictedTitle,
    robots: { index: false, follow: false },
  };
}

export default function AccountRestrictedPage() {
  return <AccountRestricted />;
}
