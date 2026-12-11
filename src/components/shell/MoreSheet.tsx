"use client";
import { useTranslations } from "next-intl";
import { BottomSheet } from "@/components/common/BottomSheet";
import { Link, usePathname } from "@/i18n/navigation";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";
import { isActive, moreItemsForRole } from "./nav-items";

/** Phone "More" sheet: every screen that does not fit in the bottom bar. */
export function MoreSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const { role } = useSession();
  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title={t("moreTitle")}>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {moreItemsForRole(role).map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={() => onOpenChange(false)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-12 items-center gap-4 rounded-full px-4 py-2 text-base",
                  active ? "bg-active font-bold text-brand-dark" : "text-ink hover:bg-state-hover",
                )}
              >
                <item.icon aria-hidden filled={active} className="size-6 shrink-0" />
                {t(item.label)}
              </Link>
            </li>
          );
        })}
      </ul>
    </BottomSheet>
  );
}
