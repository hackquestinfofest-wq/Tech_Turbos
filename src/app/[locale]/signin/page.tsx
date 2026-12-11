import { setRequestLocale } from "next-intl/server";
import { SignInScreen } from "@/components/screens/signin/SignInScreen";

export default async function Page({ params }: PageProps<"/[locale]/signin">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <SignInScreen />;
}
