import type { Metadata } from "next";
import ReportCase from "@/components/admin/ReportCase";
import { getDictionary } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return {
    title: t.meta.adminReportTitle,
  };
}

export default async function AdminReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ReportCase reportId={id} />;
}
