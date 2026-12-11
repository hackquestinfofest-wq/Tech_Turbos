"use client";
import { Map as MapIcon, Route, SquarePen } from "@/components/icons";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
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
import { useSession } from "@/lib/session";
import type { Road } from "@/lib/types";

export function HomeScreen() {
  const t = useTranslations();
  const ready = useAppState((s) => s.ready);
  const { roads, villages, facilities } = useAppState((s) => s.snapshot);
  const { villageId } = useSession();
  const statuses = useRoadStatuses();
  const [selected, setSelected] = useState<Road | null>(null);
  const village = villages.find((v) => v.id === villageId);

  const issues = useMemo(() => {
    if (!village) return [];
    return roads
      .filter((r) => statuses.get(r.id)?.status !== "open")
      .map((r) => ({ road: r, km: kmToRoad(village.center, r.geometry) }))
      .sort((a, b) => a.km - b.km)
      .slice(0, 3);
  }, [roads, statuses, village]);

  if (!ready) return <HomeSkeleton />;

  const overall = villageStatus(roads.map((r) => statuses.get(r.id)?.status ?? "unverified"));
  const blockedCount = roads.filter((r) => statuses.get(r.id)?.status === "blocked").length;

  return (
    <>
      <h1 className="sr-only">{t("home.title")}</h1>
      <NetworkBanner />

      <section aria-labelledby="village-title" className="flex flex-col gap-5 rounded-3xl bg-background p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="village-title" className="text-[1.375rem] leading-tight text-ink">
            {t("home.villageStatus", { village: village?.name ?? "" })}
          </h2>
          <StatusPill status={overall} size="lg" />
        </div>
        <p className="text-base text-ink-muted">
          {blockedCount > 0 ? t("home.summaryBlocked", { count: blockedCount }) : overall === "open" ? t("home.summaryOpen") : t("status.unverifiedHint")}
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

      <section aria-labelledby="issues-title" className="flex flex-col gap-1 rounded-3xl bg-background p-2 md:p-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-2">
          <h2 id="issues-title" className="text-lg font-medium text-ink">{t("home.nearestIssues")}</h2>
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
      <Skeleton className="h-48 rounded-3xl bg-background" />
      <Skeleton className="h-64 rounded-3xl bg-background" />
    </div>
  );
}
