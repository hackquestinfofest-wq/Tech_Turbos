import { setRequestLocale } from "next-intl/server";
import { ExamplesScreen } from "@/components/screens/examples/ExamplesScreen";

/** Storybook-style gallery of shared components. Not in the navigation. */
export default async function ExamplesPage({ params }: PageProps<"/[locale]/examples">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ExamplesScreen />;
}
