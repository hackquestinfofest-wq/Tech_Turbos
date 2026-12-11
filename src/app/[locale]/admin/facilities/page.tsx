import { setRequestLocale } from "next-intl/server";
import { FacilitiesScreen } from "@/components/screens/admin/FacilitiesScreen";

export default async function Page({ params }: PageProps<"/[locale]/admin/facilities">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <FacilitiesScreen />;
}
