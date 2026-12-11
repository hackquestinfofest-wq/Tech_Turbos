import { setRequestLocale } from "next-intl/server";
import { AuditScreen } from "@/components/screens/admin/AuditScreen";

export default async function Page({ params }: PageProps<"/[locale]/admin/audit">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <AuditScreen />;
}
