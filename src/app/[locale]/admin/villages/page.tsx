import { setRequestLocale } from "next-intl/server";
import { VillagesScreen } from "@/components/screens/admin/VillagesScreen";

export default async function Page({ params }: PageProps<"/[locale]/admin/villages">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <VillagesScreen />;
}
