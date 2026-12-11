"use client";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { TriangleAlert } from "@/components/icons";
import type { DangerZone } from "@/lib/sim/zones";

/** Short warning when the user is in or near a danger zone. Vibrates once if the phone can. */
export function ZoneWarning({ zone, metres }: { zone: DangerZone; metres: number }) {
  const t = useTranslations("sim");
  const warned = useRef<string | null>(null);
  useEffect(() => {
    if (warned.current === zone.id) return;
    warned.current = zone.id;
    navigator.vibrate?.([300, 150, 300]);
  }, [zone.id]);
  return (
    <p role="alert" className="flex items-start gap-2 rounded-2xl bg-status-blocked p-4 text-lg font-semibold text-background" data-testid="zone-warning">
      <TriangleAlert aria-hidden className="mt-0.5 size-6 shrink-0" />
      {metres === 0 ? t("insideZone", { type: t(`zone.${zone.type}`), place: zone.place }) : t("nearZone", { type: t(`zone.${zone.type}`), place: zone.place, m: Math.round(metres) })}
    </p>
  );
}
