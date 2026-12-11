"use client";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { usePack, usePosition } from "@/lib/sim/hooks";
import { findRoutes } from "@/lib/sim/route";
import { SAMPLE_ZONES } from "@/lib/sim/zones";
import { RoutePanel } from "./RoutePanel";

/**
 * Other roads anywhere in Goa: worked out on the phone, from its GPS position,
 * on the stored Goa map, to the nearest safe places, avoiding danger zones.
 */
export function RoutesFromHere() {
  const t = useTranslations("sim");
  const pack = usePack();
  // The real GPS, as on Home: practice mode only applies to the SOS screens.
  const { fix, denied } = usePosition(false);
  const at = fix?.at;
  const routes = useMemo(() => {
    if (pack.status !== "ready" || !at) return null;
    return findRoutes(pack.pack.graph, at, pack.pack.places, pack.blocked, SAMPLE_ZONES, { mode: "car", limit: 3 });
  }, [pack, at]);

  return (
    <section aria-labelledby="from-here" className="flex flex-col gap-3 card p-5" data-testid="routes-from-here">
      <h2 id="from-here" className="text-xl font-semibold text-ink">{t("fromHereTitle")}</h2>
      <p className="text-base">{t("fromHereBody")}</p>
      {!fix && <p className="text-base font-semibold">{denied ? t("noGps") : t("findingGps")}</p>}
      {pack.status === "ready" && at && routes && routes.length > 0 && <RoutePanel pack={pack.pack} from={at} routes={routes} mapLabel={t("safeMap")} />}
      {routes && routes.length === 0 && <p role="alert" className="text-base font-semibold text-status-blocked">{t("noRoute")}</p>}
    </section>
  );
}
