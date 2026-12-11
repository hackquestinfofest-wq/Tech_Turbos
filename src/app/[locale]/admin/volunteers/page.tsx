import { setRequestLocale } from "next-intl/server";
import { VolunteersScreen } from "@/components/screens/admin/VolunteersScreen";

export default async function Page({ params }: PageProps<"/[locale]/admin/volunteers">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <VolunteersScreen />;
}
