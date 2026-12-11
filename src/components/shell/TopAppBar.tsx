"use client";
import { MapPinned } from "@/components/icons";
import { useTranslations } from "next-intl";
import { NetworkPill } from "@/components/common/NetworkBanner";
import { SosLink } from "@/components/common/SosLink";
import { Link } from "@/i18n/navigation";
import { useAppState } from "@/lib/data/store";
import { useSession } from "@/lib/session";
import { AppLogo, Wordmark } from "./AppLogo";

/**
 * Frosted white top bar, as on imperiumnetworks.in: wordmark on phones,
 * the village as a lavender pill, network status, and the profile avatar.
 */
export function TopAppBar() {
  const t = useTranslations();
  const { villageId, displayName, role } = useSession();
  const villages = useAppState((s) => s.snapshot.villages);
  const village = villages.find((v) => v.id === villageId);
  const initial = (displayName ?? t(`profile.role${roleKey(role)}`)).charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-background/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
      <div className="mx-auto flex min-h-16 w-full max-w-[1200px] items-center gap-2 px-4 md:min-h-[72px] md:px-8">
        <Link href="/" aria-label={t("app.name")} className="flex shrink-0 items-center gap-2 md:hidden">
          <AppLogo className="size-10" />
          <Wordmark name={t("app.name")} className="text-xl max-[459px]:sr-only" />
        </Link>
        <div className="hidden min-w-0 items-center gap-2 rounded-full border border-line bg-background py-1.5 pr-4 pl-2 shadow-card md:flex">
          <span aria-hidden className="flex size-8 items-center justify-center rounded-full bg-active text-brand">
            <MapPinned className="size-5" />
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate font-display text-lg font-semibold text-ink" data-testid="village-name">
              {village?.name ?? t("app.name")}
            </span>
            <span className="truncate text-base text-ink-muted">{t("app.tagline")}</span>
          </span>
        </div>
        <span className="flex-1" />
        <SosLink />
        <NetworkPill />
        <Link
          href="/profile"
          aria-label={t("nav.profile")}
          className="flex size-12 shrink-0 items-center justify-center rounded-full"
        >
          <span aria-hidden className="flex size-10 items-center justify-center rounded-full bg-grad-brand font-display text-lg font-semibold text-background ring-2 ring-background shadow-glow">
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
