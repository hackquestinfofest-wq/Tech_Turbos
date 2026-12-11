"use client";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { SelectField } from "@/components/admin/Field";
import { DASHBOARD_ROLES, StaffGate } from "@/components/admin/StaffGate";
import { useScope, useVillageOptions } from "@/components/admin/useScope";
import { PageHeader } from "@/components/common/PageHeader";
import { LazyRoadMap } from "@/components/map/LazyRoadMap";
import { MapLegend } from "@/components/map/MapLegend";
import { RoadDetailsSheet } from "@/components/screens/map/RoadDetailsSheet";
import { useNow } from "@/hooks/useRelativeTime";
import { useRoadStatuses } from "@/hooks/useRoadStatuses";
import { useAppState } from "@/lib/data/store";
import type { Road, ServiceType } from "@/lib/types";

const DAY = 24 * 60 * 60 * 1000;
const WINDOWS = { all: Infinity, "24h": DAY, "7d": 7 * DAY } as const;

export function LiveMapScreen() {
  return (
    <StaffGate roles={DASHBOARD_ROLES}>
      <LiveMapBody />
    </StaffGate>
  );
}

/** Every road coloured by status, filtered by village, service or time. */
function LiveMapBody() {
  const t = useTranslations();
  const { roads, reports, facilities } = useAppState((s) => s.snapshot);
  const statuses = useRoadStatuses();
  const scope = useScope();
  const now = useNow();
  const villageOptions = useVillageOptions(t("common.all"));
  const [village, setVillage] = useState("all");
  const [service, setService] = useState<"all" | ServiceType>("all");
  const [time, setTime] = useState<keyof typeof WINDOWS>("all");
  const [selected, setSelected] = useState<Road | null>(null);

  const shown = useMemo(() => {
    return roads.filter((road) => {
      if (!scope.has(road.villageId)) return false;
      if (village !== "all" && road.villageId !== village) return false;
      if (service !== "all" && !facilities.some((f) => f.type === service && road.serviceIds.includes(f.id))) return false;
      if (time !== "all") {
        const recent = (at: number | null) => at !== null && now - at <= WINDOWS[time];
        if (!recent(road.verifiedAt) && !reports.some((r) => r.roadId === road.id && recent(r.clientTimestamp))) return false;
      }
      return true;
    });
  }, [roads, reports, facilities, scope, village, service, time, now]);

  const center = (scope.villages.find((v) => v.id === village) ?? scope.villages[0])?.center;

  return (
    <>
      <PageHeader title={t("nav.liveMap")} />
      <div className="card grid gap-3 p-4 sm:grid-cols-3">
        <SelectField id="f-village" label={t("admin.filterVillage")} value={village} onChange={setVillage} options={villageOptions} />
        <SelectField
          id="f-service"
          label={t("admin.filterService")}
          value={service}
          onChange={(v) => setService(v as typeof service)}
          options={[{ value: "all", label: t("common.all") }, ...(["clinic", "school", "pharmacy", "transport"] as const).map((s) => ({ value: s, label: t(`services.${s}`) }))]}
        />
        <SelectField
          id="f-time"
          label={t("admin.filterTime")}
          value={time}
          onChange={(v) => setTime(v as keyof typeof WINDOWS)}
          options={[{ value: "all", label: t("common.all") }, { value: "24h", label: t("admin.last24h") }, { value: "7d", label: t("admin.last7d") }]}
        />
      </div>
      <div className="card h-[60dvh] min-h-80 p-0">
        {center && (
          <LazyRoadMap
            key={village}
            center={center}
            zoom={village === "all" ? 12 : 14}
            roads={shown}
            statusOf={(id) => statuses.get(id)?.status ?? "unverified"}
            onSelectRoad={setSelected}
            label={t("nav.liveMap")}
          />
        )}
      </div>
      <p className="text-base text-ink-muted" aria-live="polite">{t("admin.roadsShown", { count: shown.length })}</p>
      <MapLegend />
      <RoadDetailsSheet road={selected} onClose={() => setSelected(null)} />
    </>
  );
}
