import { setRequestLocale } from "next-intl/server";
import { ZonesScreen } from "@/components/sim/ZonesScreen";

export default async function Page({ params }: PageProps<"/[locale]/zones">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ZonesScreen />;
}
