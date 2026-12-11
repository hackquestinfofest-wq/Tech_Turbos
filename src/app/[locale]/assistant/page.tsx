import { setRequestLocale } from "next-intl/server";
import { AssistantScreen } from "@/components/screens/assistant/AssistantScreen";

export default async function Page({ params }: PageProps<"/[locale]/assistant">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <AssistantScreen />;
}
