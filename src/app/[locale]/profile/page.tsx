import { setRequestLocale } from "next-intl/server";
import { ProfileScreen } from "@/components/screens/profile/ProfileScreen";

export default async function Page({ params }: PageProps<"/[locale]/profile">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ProfileScreen />;
}
