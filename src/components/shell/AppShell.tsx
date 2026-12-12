"use client";
import { useTranslations } from "next-intl";
import { SimShell, isSimPath } from "@/components/sim/SimShell";
import { usePathname } from "@/i18n/navigation";
import { AppBootstrap } from "./AppBootstrap";
import { BottomNav } from "./BottomNav";
import { Sidebar } from "./Sidebar";
import { TopAppBar } from "./TopAppBar";

/**
 * Responsive shell: bottom bar under 768px, sidebar from 768px up.
 * Content is capped at 1200px and never uses fixed widths.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations("app");
  const pathname = usePathname();
  if (isSimPath(pathname)) return <SimShell>{children}</SimShell>;
  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-brand px-4 py-3 text-background focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {t("skipToContent")}
      </a>
      <AppBootstrap />
      <div className="flex min-h-dvh">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopAppBar />
          <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-5 px-3 pt-2 pb-[calc(8rem+env(safe-area-inset-bottom))] outline-none md:px-6 md:pt-2 md:pb-10">
            {children}
          </main>
        </div>
      </div>
      <BottomNav />
    </>
  );
}
