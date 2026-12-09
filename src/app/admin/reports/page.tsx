import type { Metadata } from "next";
import ReportQueue from "@/components/admin/ReportQueue";
import { getDictionary } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return {
    title: t.meta.adminReportsTitle,
  };
}

export default function AdminReportsPage() {
  return <ReportQueue />;
}
