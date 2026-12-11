import { setRequestLocale } from "next-intl/server";
import { LiveMapScreen } from "@/components/screens/admin/LiveMapScreen";

export default async function Page({ params }: PageProps<"/[locale]/admin/live-map">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <LiveMapScreen />;
}
