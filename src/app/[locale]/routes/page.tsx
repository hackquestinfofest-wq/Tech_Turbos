import { setRequestLocale } from "next-intl/server";
import { RoutesScreen } from "@/components/screens/routes/RoutesScreen";

export default async function Page({ params }: PageProps<"/[locale]/routes">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <RoutesScreen />;
}
