import { setRequestLocale } from "next-intl/server";
import { MapScreen } from "@/components/screens/map/MapScreen";

export default async function Page({ params }: PageProps<"/[locale]/map">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <MapScreen />;
}
