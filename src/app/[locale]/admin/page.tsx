import { setRequestLocale } from "next-intl/server";
import { DashboardScreen } from "@/components/screens/admin/DashboardScreen";

export default async function Page({ params }: PageProps<"/[locale]/admin">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <DashboardScreen />;
}
