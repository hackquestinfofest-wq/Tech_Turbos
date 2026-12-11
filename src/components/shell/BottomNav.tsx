"use client";
import { Ellipsis, SquarePen } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { useSession, STAFF_ROLES } from "@/lib/session";
import { cn } from "@/lib/utils";
import { MoreSheet } from "./MoreSheet";
import { NAV_ITEMS, isActive, type NavItem } from "./nav-items";

const byHref = (href: string) => NAV_ITEMS.find((i) => i.href === href)!;

/**
 * Material 3 navigation bar for phones (< 768px): Home, Assistant, Report
 * (centre, elevated FAB), Alerts, and Profile for residents or More for staff.
 */
export function BottomNav() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const { role } = useSession();
  const [moreOpen, setMoreOpen] = useState(false);
  const staff = STAFF_ROLES.includes(role);

  const destination = (item: NavItem) => {
    const label = item.href === "/assistant" ? "assistantShort" : item.label;
    const active = isActive(pathname, item.href);
    return (
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className="group flex min-h-16 flex-col items-center justify-center gap-1 px-0.5"
      >
        <span className={cn("flex h-8 w-14 items-center justify-center rounded-full transition-colors", active ? "bg-secondary-container" : "group-hover:bg-state-hover")}>
          <item.icon aria-hidden className={cn("size-6", active ? "text-brand-dark" : "text-ink-muted")} strokeWidth={active ? 2.4 : 2} />
        </span>
        <span className={cn("max-w-full truncate text-base leading-tight", active ? "font-bold text-ink" : "text-ink-muted")}>{t(label)}</span>
      </Link>
    );
  };

  return (
    <nav aria-label={t("main")} className="fixed inset-x-0 bottom-0 z-40 bg-surface-container pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-5 items-end px-1 pt-1 pb-1">
        <li>{destination(byHref("/"))}</li>
        <li>{destination(byHref("/assistant"))}</li>
        <li className="flex justify-center">
          <Link
            href="/report"
            aria-current={isActive(pathname, "/report") ? "page" : undefined}
            className="-mt-6 flex flex-col items-center gap-1"
          >
            <span className="flex size-14 items-center justify-center rounded-2xl bg-brand text-background shadow-elev-3">
              <SquarePen aria-hidden className="size-6" />
            </span>
            <span className="text-base leading-tight font-bold text-ink">{t("report")}</span>
          </Link>
        </li>
        <li>{destination(byHref("/alerts"))}</li>
        <li>
          {staff ? (
            <button type="button" onClick={() => setMoreOpen(true)} aria-haspopup="dialog" className="group flex min-h-16 w-full flex-col items-center justify-center gap-1">
              <span className="flex h-8 w-14 items-center justify-center rounded-full group-hover:bg-state-hover">
                <Ellipsis aria-hidden className="size-6 text-ink-muted" />
              </span>
              <span className="text-base leading-tight text-ink-muted">{t("more")}</span>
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
