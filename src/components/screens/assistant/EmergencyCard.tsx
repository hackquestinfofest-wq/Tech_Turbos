"use client";
import { useTranslations } from "next-intl";
import { Phone, Siren } from "@/components/icons";

/** 108 and 112, shown first whenever a question sounds like an emergency. Works with no signal. */
export function EmergencyCard() {
  const t = useTranslations("assistant");
  return (
    <div data-testid="emergency-card" className="flex flex-col gap-3 rounded-3xl border-2 border-status-blocked bg-background p-4">
      <p className="flex items-center gap-2 text-lg font-semibold text-ink">
        <Siren aria-hidden className="size-6 text-status-blocked" />
        {t("emergencyTitle")}
      </p>
      <div className="flex flex-wrap gap-3">
        <a href="tel:108" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-status-blocked px-5 text-base font-semibold text-white">
          <Phone aria-hidden className="size-5" /> {t("ambulance")}
        </a>
        <a href="tel:112" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-status-blocked px-5 text-base font-semibold text-white">
          <Phone aria-hidden className="size-5" /> {t("emergency")}
        </a>
      </div>
    </div>
  );
}
