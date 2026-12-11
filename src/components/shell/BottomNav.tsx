"use client";
import { Ellipsis, SquarePen } from "@/components/icons";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { useSession, STAFF_ROLES } from "@/lib/session";
import { cn } from "@/lib/utils";
import { MoreSheet } from "./MoreSheet";
import { NAV_ITEMS, isActive, type NavItem } from "./nav-items";

const byHref = (href: string) => NAV_ITEMS.find((i) => i.href === href)!;

/**
 * Phone tab bar (< 768px): frosted white, purple active pill, and a raised
 * gradient Report button in the centre. Profile for residents, More for staff.
 */
export function BottomNav() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const { role } = useSession();
  const [moreOpen, setMoreOpen] = useState(false);
  const staff = STAFF_ROLES.includes(role);

  const tab = (label: string, icon: React.ReactNode, active: boolean) => (
    <>
      <span className={cn("flex h-8 w-14 items-center justify-center rounded-full transition-colors", active ? "bg-active text-brand" : "text-ink-muted group-hover:bg-state-hover")}>
        {icon}
      </span>
      <span className={cn("max-w-full truncate text-base leading-tight", active ? "font-semibold text-brand" : "text-ink-muted")}>{label}</span>
    </>
  );

  const destination = (item: NavItem) => {
    const active = isActive(pathname, item.href);
    return (
      <Link href={item.href} aria-current={active ? "page" : undefined} className="group flex min-h-16 flex-col items-center justify-center gap-1 px-0.5">
        {tab(t(item.href === "/assistant" ? "assistantShort" : item.label), <item.icon aria-hidden filled={active} className="size-6" />, active)}
      </Link>
    );
  };

  return (
    <nav aria-label={t("main")} className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
      <ul className="grid grid-cols-5 items-end rounded-[28px] border border-line bg-background/90 px-1 py-1 shadow-[0_12px_40px_-12px_rgb(10_91_196_/_0.35)] backdrop-blur-xl">
        <li>{destination(byHref("/"))}</li>
        <li>{destination(byHref("/assistant"))}</li>
        <li className="flex justify-center">
          <Link href="/report" aria-current={isActive(pathname, "/report") ? "page" : undefined} className="-mt-7 flex flex-col items-center gap-1">
            <span className="flex size-14 items-center justify-center rounded-full bg-grad-brand text-background shadow-glow ring-4 ring-background">
              <SquarePen aria-hidden className="size-6" />
            </span>
            <span className="text-base leading-tight font-semibold text-ink">{t("report")}</span>
          </Link>
        </li>
        <li>{destination(byHref("/alerts"))}</li>
        <li>
          {staff ? (
            <button type="button" onClick={() => setMoreOpen(true)} aria-haspopup="dialog" className="group flex min-h-16 w-full flex-col items-center justify-center gap-1">
              {tab(t("more"), <Ellipsis aria-hidden className="size-6" />, false)}
            </button>
          ) : (
            destination(byHref("/profile"))
          )}
        </li>
      </ul>
      {staff && <MoreSheet open={moreOpen} onOpenChange={setMoreOpen} />}
    </nav>
  );
}
