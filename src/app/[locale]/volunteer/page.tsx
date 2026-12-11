import { setRequestLocale } from "next-intl/server";
import { VerifyScreen } from "@/components/screens/volunteer/VerifyScreen";

export default async function Page({ params }: PageProps<"/[locale]/volunteer">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <VerifyScreen />;
}
