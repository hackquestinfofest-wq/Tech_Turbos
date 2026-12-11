import { setRequestLocale } from "next-intl/server";
import { ReportsQueueScreen } from "@/components/screens/admin/ReportsQueueScreen";

export default async function Page({ params }: PageProps<"/[locale]/admin/reports">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ReportsQueueScreen />;
}
