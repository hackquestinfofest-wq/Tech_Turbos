import { setRequestLocale } from "next-intl/server";
import { RolesScreen } from "@/components/screens/admin/RolesScreen";

export default async function Page({ params }: PageProps<"/[locale]/admin/roles">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <RolesScreen />;
}
