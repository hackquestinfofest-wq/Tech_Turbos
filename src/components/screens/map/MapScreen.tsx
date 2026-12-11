"use client";
import { WhenReady } from "@/components/common/ScreenSkeleton";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { ErrorMessage } from "@/components/common/ErrorMessage";
import { PageHeader } from "@/components/common/PageHeader";
import { LazyRoadMap } from "@/components/map/LazyRoadMap";
import { MapLegend } from "@/components/map/MapLegend";
import { useRoadStatuses } from "@/hooks/useRoadStatuses";
import { useAppState } from "@/lib/data/store";
import { useNetworkState } from "@/lib/network";
import { useSession } from "@/lib/session";
import { isMapSaved } from "@/lib/tiles";
import type { Road } from "@/lib/types";
import { RoadDetailsSheet } from "./RoadDetailsSheet";
import { useHere } from "@/lib/location";

export function MapScreen() {
  return (
    <WhenReady>
      <MapScreenBody />
    </WhenReady>
  );
}

function MapScreenBody() {
  const t = useTranslations();
  const { roads, villages, routes } = useAppState((s) => s.snapshot);
  const { villageId } = useSession();
  const statuses = useRoadStatuses();
  const network = useNetworkState();
  const [selected, setSelected] = useState<Road | null>(null);
  const village = villages.find((v) => v.id === villageId);
  const here = useHere();

  // Alternates in blue: routes whose roads are all open.
  const alternates = useMemo(
    () =>
      routes
        .filter((r) => r.fromVillageId === villageId && r.roadIds.every((id) => statuses.get(id)?.status === "open"))
        .map((r) => r.geometry),
    [routes, villageId, statuses],
  );

  return (
    <>
      <PageHeader title={t("map.title")} />
      {network !== "online" && village && !isMapSaved(village.id) && <ErrorMessage kind="mapUnavailable" />}
      <div className="h-[60dvh] min-h-80 card md:h-[70dvh]">
        {village && (
          <LazyRoadMap
            center={here?.at ?? village.center}
            you={here?.at}
            youLabel={t("map.you")}
            roads={roads}
            statusOf={(id) => statuses.get(id)?.status ?? "unverified"}
            alternates={alternates}
            onSelectRoad={setSelected}
            label={t("map.mapLabel", { village: village.name })}
          />
        )}
      </div>
      <div className="card p-4">
        <MapLegend />
      </div>
      <RoadDetailsSheet road={selected} onClose={() => setSelected(null)} />
    </>
  );
}
