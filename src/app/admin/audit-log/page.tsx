import type { Metadata } from "next";
import AuditLog from "@/components/admin/AuditLog";
import { getDictionary } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return {
    title: t.meta.adminAuditLogTitle,
  };
}

export default function AdminAuditLogPage() {
  return <AuditLog />;
}
