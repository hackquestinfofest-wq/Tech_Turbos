"use client";
import { useTranslations } from "next-intl";
import { Siren } from "@/components/icons";
import { Link } from "@/i18n/navigation";

/** Red SOS button, on every screen of the resident app. Opens the SOS screen. */
export function SosLink() {
  const t = useTranslations("nav");
  return (
    <Link
      href="/sos"
      aria-label={t("sosLabel")}
      data-testid="sos-link"
      className="flex min-h-12 shrink-0 items-center gap-1 rounded-full bg-status-blocked px-3 font-display text-base font-bold text-background"
    >
      <Siren aria-hidden filled className="size-5" />
      SOS
    </Link>
  );
}
