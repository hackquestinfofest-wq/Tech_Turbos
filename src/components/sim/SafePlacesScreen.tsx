"use client";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { usePack, usePosition, usePractice, useNow } from "@/lib/sim/hooks";
import { findRoutes, type Mode } from "@/lib/sim/route";
import { SAMPLE_ZONES, approaching } from "@/lib/sim/zones";
import { cn } from "@/lib/utils";
import { DataAge } from "./DataAge";
import { RoutePanel } from "./RoutePanel";
import { ZoneWarning } from "./ZoneWarning";
import { relative } from "./time";

const MODES: Mode[] = ["car", "bike", "foot"];

/** Before getting stuck: the nearest safe places still reachable, by travel time, on the phone's own map. */
export function SafePlacesScreen() {
  const t = useTranslations("sim");
  const now = useNow();
  const pack = usePack();
  const [practice] = usePractice();
  const { fix, denied } = usePosition(practice);
  const [mode, setMode] = useState<Mode>("car");

  const at = fix?.at;
  const routes = useMemo(() => {
    if (pack.status !== "ready" || !at) return null;
    return findRoutes(pack.pack.graph, at, pack.pack.places, pack.blocked, SAMPLE_ZONES, { mode, limit: 5 });
  }, [pack, at, mode]);
  const near = at ? approaching(at, SAMPLE_ZONES) : null;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-3xl font-bold text-ink">{t("safeTitle")}</h1>
      <DataAge pack={pack} now={now} />
      {near && <ZoneWarning zone={near.zone} metres={near.metres} />}
      <p className="text-base" data-testid="gps">
        {!fix && (denied ? t("noGps") : t("findingGps"))}
        {fix && (fix.stale ? t("lastKnown", { when: relative(t, fix.time, now) }) : t("fromHere"))}
        {fix?.practice && <span className="font-semibold text-deep"> · {t("practicePosition")}</span>}
      </p>
      <div role="radiogroup" aria-label={t("travelBy")} className="grid grid-cols-3 gap-2">
        {MODES.map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={mode === m}
            onClick={() => setMode(m)}
            className={cn("min-h-12 rounded-full border text-base font-semibold", mode === m ? "border-brand bg-brand text-background" : "border-line text-deep")}
          >
            {t(`mode.${m}`)}
          </button>
        ))}
      </div>
      {pack.status === "ready" && at && routes && routes.length > 0 && (
        <RoutePanel key={mode} pack={pack.pack} from={at} routes={routes} mapLabel={t("safeMap")} />
      )}
      {routes && routes.length === 0 && (
        <p role="alert" className="rounded-2xl bg-status-blocked/10 p-4 text-base font-semibold text-status-blocked" data-testid="no-route">
          {t("noRoute")}
        </p>
      )}
    </div>
  );
}
