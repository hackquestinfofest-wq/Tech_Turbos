import { setRequestLocale } from "next-intl/server";
import { AlertsScreen } from "@/components/screens/alerts/AlertsScreen";

export default async function Page({ params }: PageProps<"/[locale]/alerts">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <AlertsScreen />;
}
