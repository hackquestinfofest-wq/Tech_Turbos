"use client";
import { Map as MapIcon, Route, SquarePen } from "@/components/icons";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { EmptyState } from "@/components/common/EmptyState";
import { NetworkBanner } from "@/components/common/NetworkBanner";
import { RoadCard } from "@/components/common/RoadCard";
import { StatusPill } from "@/components/common/StatusPill";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { RoadDetailsSheet } from "@/components/screens/map/RoadDetailsSheet";
import { useRoadStatuses, villageStatus } from "@/hooks/useRoadStatuses";
import { Link } from "@/i18n/navigation";
import { useAppState } from "@/lib/data/store";
import { kmToRoad } from "@/lib/geo";
import { useHere } from "@/lib/location";
import { ReplyAlert } from "./ReplyAlert";
import { SosCard } from "./SosCard";
import { useSession } from "@/lib/session";
import type { Road } from "@/lib/types";

const NEAR_KM = 30;

/** Roads within NEAR_KM of a point, nearest first. */
function nearbyRoads(roads: Road[], from: [number, number]) {
  return roads
    .map((road) => ({ road, km: kmToRoad(from, road.geometry) }))
    .filter((x) => x.km <= NEAR_KM)
    .sort((a, b) => a.km - b.km);
}

export function HomeScreen() {
  const t = useTranslations();
  const ready = useAppState((s) => s.ready);
  const { roads, villages, facilities } = useAppState((s) => s.snapshot);
  const { villageId } = useSession();
  const statuses = useRoadStatuses();
  const [selected, setSelected] = useState<Road | null>(null);
  const village = villages.find((v) => v.id === villageId);
  const here = useHere();
  const from = here?.at ?? village?.center;

  // Roads within 30 km of the device (or of the village when there is no GPS).
  const near = from ? nearbyRoads(roads, from) : [];
  const nearRoads = near.map((x) => x.road);
  const issues = near.filter((x) => statuses.get(x.road.id)?.status !== "open").slice(0, 3);

  if (!ready) return <HomeSkeleton />;

  // With no roads on record nearby, nothing has been checked: never show "open".
  const overall = nearRoads.length ? villageStatus(nearRoads.map((r) => statuses.get(r.id)?.status ?? "unverified")) : "unverified";
  const blockedCount = nearRoads.filter((r) => statuses.get(r.id)?.status === "blocked").length;

  return (
    <>
      <h1 className="sr-only">{t("home.title")}</h1>
      <NetworkBanner />
      <ReplyAlert />
      <SosCard />

      <section aria-labelledby="village-title" className="card relative flex flex-col gap-5 overflow-hidden bg-grad-soft p-5 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="village-title" className="text-[1.625rem] leading-tight font-bold md:text-[2rem]">
            {t("home.villageStatus", { village: village?.name ?? "" })}
          </h2>
          <StatusPill status={overall} size="lg" />
        </div>
        <p className="text-base text-ink-muted">
          {blockedCount > 0 ? t("home.summaryBlocked", { count: blockedCount }) : !nearRoads.length ? t("home.noRoadsNear") : overall === "open" ? t("home.summaryOpen") : t("status.unverifiedHint")}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/routes">
              <Route aria-hidden className="size-5" />
              {t("home.showAlternates")}
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/map">
              <MapIcon aria-hidden className="size-5" />
              {t("home.seeMap")}
            </Link>
          </Button>
        </div>
      </section>

      <section aria-labelledby="issues-title" className="flex flex-col gap-1 card p-2 md:p-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-2">
          <h2 id="issues-title" className="text-xl font-semibold">{t("home.nearestIssues")}</h2>
          <Button asChild variant="secondary" className="hidden md:inline-flex">
            <Link href="/report">
              <SquarePen aria-hidden className="size-5" />
              {t("home.reportRoad")}
            </Link>
          </Button>
        </div>
        {issues.length === 0 ? (
          <EmptyState message={t("empty.noIssues")} />
        ) : (
          <ul className="flex flex-col divide-y divide-outline-variant">
            {issues.map(({ road }) => (
              <li key={road.id}>
                <RoadCard flat road={road} derived={statuses.get(road.id)!} facilities={facilities} onSelect={setSelected} />
              </li>
            ))}
          </ul>
        )}
        <Button asChild variant="secondary" className="m-2 md:hidden">
          <Link href="/report">
            <SquarePen aria-hidden className="size-5" />
            {t("home.reportRoad")}
          </Link>
        </Button>
      </section>

      <RoadDetailsSheet road={selected} onClose={() => setSelected(null)} />
    </>
  );
}

function HomeSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true">
      <Skeleton className="h-14 rounded-2xl bg-surface-container" />
      <Skeleton className="h-48 card" />
      <Skeleton className="h-64 card" />
    </div>
  );
}
