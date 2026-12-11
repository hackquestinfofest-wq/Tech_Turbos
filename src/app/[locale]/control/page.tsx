import { setRequestLocale } from "next-intl/server";
import { ControlScreen } from "@/components/sim/ControlScreen";

export default async function Page({ params }: PageProps<"/[locale]/control">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ControlScreen />;
}
