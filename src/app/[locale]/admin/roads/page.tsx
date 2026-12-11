import { setRequestLocale } from "next-intl/server";
import { RoadsScreen } from "@/components/screens/admin/RoadsScreen";

export default async function Page({ params }: PageProps<"/[locale]/admin/roads">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <RoadsScreen />;
}
