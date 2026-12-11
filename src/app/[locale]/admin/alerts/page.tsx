import { setRequestLocale } from "next-intl/server";
import { AlertRulesScreen } from "@/components/screens/admin/AlertRulesScreen";

export default async function Page({ params }: PageProps<"/[locale]/admin/alerts">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <AlertRulesScreen />;
}
