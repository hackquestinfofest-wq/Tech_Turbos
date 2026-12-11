import { setRequestLocale } from "next-intl/server";
import { ReportScreen } from "@/components/screens/report/ReportScreen";

export default async function Page({ params }: PageProps<"/[locale]/report">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ReportScreen />;
}
