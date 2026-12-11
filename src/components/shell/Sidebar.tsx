"use client";
import { SquarePen } from "@/components/icons";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";
import { AppLogo, Wordmark } from "./AppLogo";
import { isActive, itemsForRole } from "./nav-items";

const RESIDENT_HREFS = ["/", "/assistant", "/alerts", "/map", "/routes"];

/** Side navigation (>= 768px): white panel, gradient Report button, lavender active pill. */
export function Sidebar() {
  const t = useTranslations();
  const pathname = usePathname();
  const { role } = useSession();
  const items = itemsForRole(role).filter((i) => i.href !== "/report" && i.href !== "/profile");
  const main = items.filter((i) => RESIDENT_HREFS.includes(i.href));
  const staff = items.filter((i) => !RESIDENT_HREFS.includes(i.href));

  const row = (item: (typeof items)[number]) => {
    const active = isActive(pathname, item.href);
    return (
      <li key={item.href}>
        <Link
          href={item.href}
          aria-current={active ? "page" : undefined}
          className={cn(
            "flex min-h-12 items-center gap-3.5 rounded-full px-4 text-base font-medium transition-colors",
            active ? "bg-active text-brand" : "text-body hover:bg-state-hover hover:text-ink",
          )}
        >
          <item.icon aria-hidden filled={active} className="size-6 shrink-0" />
          <span className="truncate">{t(`nav.${item.label}`)}</span>
        </Link>
      </li>
    );
  };

  return (
    <nav
      aria-label={t("nav.main")}
      className="sticky top-0 hidden h-dvh w-68 shrink-0 flex-col overflow-y-auto border-r border-line bg-background/80 px-4 pb-6 backdrop-blur-xl md:flex"
    >
      <Link href="/" className="flex min-h-[72px] items-center gap-2.5 px-2">
        <AppLogo className="size-11" />
        <Wordmark name={t("app.name")} className="text-[1.375rem]" />
      </Link>
      <Link
        href="/report"
        aria-current={isActive(pathname, "/report") ? "page" : undefined}
        className="mt-2 mb-5 flex min-h-13 items-center justify-center gap-2.5 rounded-full bg-brand px-6 text-base font-semibold text-background shadow-glow transition-transform hover:-translate-y-0.5"
      >
        <SquarePen aria-hidden className="size-5" />
        {t("nav.report")}
      </Link>
      <ul className="flex flex-col gap-1">{main.map(row)}</ul>
      {staff.length > 0 && (
        <>
          <p className="mt-6 mb-2 flex items-center gap-2 px-4 text-base font-semibold text-brand">
            <span aria-hidden className="h-px w-5 bg-brand" />
            {t("nav.manage")}
          </p>
          <ul className="flex flex-col gap-1">{staff.map(row)}</ul>
        </>
      )}
    </nav>
  );
}
