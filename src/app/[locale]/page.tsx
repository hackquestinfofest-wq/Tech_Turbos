import { setRequestLocale } from "next-intl/server";
import { HomeScreen } from "@/components/screens/home/HomeScreen";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <HomeScreen />;
}
