import { setRequestLocale } from "next-intl/server";
import { AnalyticsScreen } from "@/components/screens/admin/AnalyticsScreen";

export default async function Page({ params }: PageProps<"/[locale]/admin/analytics">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <AnalyticsScreen />;
}
