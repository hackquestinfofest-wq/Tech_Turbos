"use client";
import { useTranslations } from "next-intl";
import { ChevronRight, Siren } from "@/components/icons";
import { Link } from "@/i18n/navigation";

/** First thing on Home: the way to send an SOS with the exact position. */
export function SosCard() {
  const t = useTranslations("home");
  return (
    <Link href="/sos" data-testid="sos-card" className="flex min-h-16 items-center gap-4 rounded-3xl bg-status-blocked p-4 text-background shadow-card">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-background/20">
        <Siren aria-hidden filled className="size-7" />
      </span>
      <span className="flex flex-col">
        <span className="font-display text-xl font-bold">{t("sosTitle")}</span>
        <span className="text-base">{t("sosBody")}</span>
      </span>
      <ChevronRight aria-hidden className="ml-auto size-6" />
    </Link>
  );
}
