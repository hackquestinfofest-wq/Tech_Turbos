"use client";
import { SquarePen } from "@/components/icons";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";
import { AppLogo } from "./AppLogo";
import { isActive, itemsForRole } from "./nav-items";

const RESIDENT_HREFS = ["/", "/assistant", "/alerts", "/map", "/routes"];

/** Gmail-style navigation drawer (>= 768px) with a "Compose"-style Report button. */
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
            "flex min-h-12 items-center gap-4 rounded-full px-4 text-base",
            active ? "bg-active font-bold text-brand-dark" : "text-ink hover:bg-state-hover",
          )}
        >
          <item.icon aria-hidden filled={active} className="size-6 shrink-0" />
          <span className="truncate">{t(`nav.${item.label}`)}</span>
        </Link>
      </li>
    );
  };

  return (
    <nav aria-label={t("nav.main")} className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col overflow-y-auto bg-surface px-3 pb-4 md:flex">
      <Link href="/" className="flex min-h-16 items-center gap-3 rounded-full px-3">
        <AppLogo className="size-9" />
        <span className="text-[1.375rem] text-ink-muted">{t("app.name")}</span>
      </Link>
      <Link
        href="/report"
        aria-current={isActive(pathname, "/report") ? "page" : undefined}
        className="my-3 flex min-h-14 w-fit items-center gap-3 rounded-2xl bg-secondary-container px-5 pr-7 text-base font-medium text-ink transition-shadow hover:shadow-elev-1"
      >
        <SquarePen aria-hidden className="size-6" />
        {t("nav.report")}
      </Link>
      <ul className="flex flex-col">{main.map(row)}</ul>
      {staff.length > 0 && (
        <>
          <hr className="mx-4 my-3 border-outline-variant" />
          <ul className="flex flex-col">{staff.map(row)}</ul>
        </>
      )}
    </nav>
  );
}
