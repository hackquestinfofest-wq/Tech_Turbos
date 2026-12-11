"use client";
import { useTranslations } from "next-intl";
import { useCallback, useMemo } from "react";
import { usePack, usePosition, usePractice, useNow, PRACTICE_AT } from "@/lib/sim/hooks";
import { SAMPLE_ZONES, approaching, zonesNear, type DangerZone } from "@/lib/sim/zones";
import { DataAge } from "./DataAge";
import { LazyOfflineMap } from "./LazyOfflineMap";
import { useFormat } from "./RoutePanel";
import { ZoneWarning } from "./ZoneWarning";

/** Danger zones on the offline map, and a list sorted by distance. Never says a road is safe. */
export function ZonesScreen() {
  const t = useTranslations("sim");
  const f = useFormat();
  const now = useNow();
  const pack = usePack();
  const [practice] = usePractice();
  const { fix } = usePosition(practice);
  const at = fix?.at ?? PRACTICE_AT;
  const list = useMemo(() => zonesNear(at, SAMPLE_ZONES), [at]);
  const near = fix ? approaching(fix.at, SAMPLE_ZONES) : null;
  const label = useCallback((z: DangerZone) => `${t(`zone.${z.type}`)}: ${z.place}`, [t]);
  const pins = useMemo(() => (fix ? [{ at: fix.at, label: t("you"), kind: "me" as const }] : []), [fix, t]);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-3xl font-bold text-ink">{t("zonesTitle")}</h1>
      <DataAge pack={pack} now={now} />
      {near && <ZoneWarning zone={near.zone} metres={near.metres} />}
      <p role="note" className="rounded-2xl bg-status-unverified/15 p-3 text-base font-semibold text-ink">{t("sampleNote")}</p>
      {pack.status === "ready" && (
        <div className="h-[44dvh] min-h-72 overflow-hidden rounded-3xl border border-line">
          <LazyOfflineMap pack={pack.pack} center={list[0] ? [list[0].zone.lat, list[0].zone.lon] : at} zoom={11} zones={SAMPLE_ZONES} pins={pins} zoneLabel={label} label={t("zonesMap")} className="h-full w-full" />
        </div>
      )}
      <ol className="flex flex-col gap-2" data-testid="zone-list">
        {list.map(({ zone, metres }) => (
          <li key={zone.id} className="rounded-2xl border border-line p-3 text-base">
            <p className="text-lg font-semibold text-ink">{t(`zone.${zone.type}`)}: {zone.place}</p>
            <p>{metres === 0 ? t("youAreInside") : t("away", { dist: f.dist(metres) })}</p>
            <p className="text-ink-muted">
              {t("zoneSource", { source: zone.source === "sample" ? t("sampleSource") : zone.source, date: zone.date })}
              {" · "}
              {zone.reviewer ? t("reviewedBy", { name: zone.reviewer }) : t("notReviewed")}
            </p>
          </li>
        ))}
      </ol>
      <p className="text-base text-ink-muted">{t("neverSafe")}</p>
    </div>
  );
}
