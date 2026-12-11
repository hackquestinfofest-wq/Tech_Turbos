import { setRequestLocale } from "next-intl/server";
import { SafePlacesScreen } from "@/components/sim/SafePlacesScreen";

export default async function Page({ params }: PageProps<"/[locale]/safe">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <SafePlacesScreen />;
}
