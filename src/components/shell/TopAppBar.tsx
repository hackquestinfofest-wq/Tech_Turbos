"use client";
import { useTranslations } from "next-intl";
import { NetworkPill } from "@/components/common/NetworkBanner";
import { Link } from "@/i18n/navigation";
import { useAppState } from "@/lib/data/store";
import { useSession } from "@/lib/session";
import { AppLogo } from "./AppLogo";

/**
 * Gmail-style top bar: a rounded "search bar" pill on the surface colour,
 * with the village name and the network status. Profile avatar on the right.
 */
export function TopAppBar() {
  const t = useTranslations();
  const { villageId, displayName, role } = useSession();
  const villages = useAppState((s) => s.snapshot.villages);
  const village = villages.find((v) => v.id === villageId);
  const initial = (displayName ?? t(`profile.role${roleKey(role)}`)).charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-30 bg-surface pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex w-full max-w-[1200px] items-center gap-2 px-3 py-2 md:px-6 md:py-3">
        <div className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-full bg-surface-container py-1 pr-2 pl-4 md:max-w-3xl">
          <Link href="/" aria-label={t("app.name")} className="shrink-0 rounded-full md:hidden">
            <AppLogo className="size-8" />
          </Link>
          <div className="flex min-w-0 flex-1 flex-col leading-tight">
            <span className="truncate text-lg font-medium text-ink" data-testid="village-name">
              {village?.name ?? t("app.name")}
            </span>
            <span className="truncate text-base text-ink-muted max-[380px]:hidden">{t("app.tagline")}</span>
          </div>
          <NetworkPill />
        </div>
        <Link
          href="/profile"
          aria-label={t("nav.profile")}
          className="flex size-12 shrink-0 items-center justify-center rounded-full hover:bg-state-hover"
        >
          <span aria-hidden className="flex size-9 items-center justify-center rounded-full bg-brand-dark text-lg font-medium text-background">
            {initial}
          </span>
        </Link>
      </div>
    </header>
  );
}

function roleKey(role: string) {
  return { resident: "Resident", volunteer: "Volunteer", village_admin: "VillageAdmin", super_admin: "SuperAdmin", viewer: "Viewer" }[role] ?? "Resident";
}
