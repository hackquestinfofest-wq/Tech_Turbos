import { setRequestLocale } from "next-intl/server";
import { SosScreen } from "@/components/sim/SosScreen";

export default async function Page({ params }: PageProps<"/[locale]/sos">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <SosScreen />;
}
