"use client";
import { LocateFixed, Search } from "@/components/icons";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorMessage } from "@/components/common/ErrorMessage";
import { ShowMoreList } from "@/components/common/ShowMoreList";
import { StatusPill } from "@/components/common/StatusPill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRoadStatuses } from "@/hooks/useRoadStatuses";
import { handleError, type UserErrorKind } from "@/lib/errors";
import { kmToRoad } from "@/lib/geo";
import { getPosition } from "@/lib/media";
import type { LatLng, Road } from "@/lib/types";

/** Step 1: pick the road by search, or let GPS find the nearest one. */
export function StepRoad({ roads, onPick }: { roads: Road[]; onPick: (road: Road, gps?: LatLng) => void }) {
  const t = useTranslations();
  const statuses = useRoadStatuses();
  const [query, setQuery] = useState("");
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<UserErrorKind | null>(null);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return roads;
    return roads.filter((r) => [r.name, r.from, r.to, r.shortCode].some((s) => s.toLowerCase().includes(q)));
  }, [roads, query]);

  async function locate() {
    setLocating(true);
    setError(null);
    try {
      const here = await getPosition();
      const nearest = [...roads].sort((a, b) => kmToRoad(here, a.geometry) - kmToRoad(here, b.geometry))[0];
      if (nearest) onPick(nearest, here);
    } catch (e) {
      setError(handleError(e, "gpsUnavailable"));
    } finally {
      setLocating(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Button variant="secondary" onClick={locate} disabled={locating} className="self-start">
        <LocateFixed aria-hidden className="size-5" />
        {locating ? t("common.loading") : t("report.useGps")}
      </Button>
      {error && <ErrorMessage kind={error} />}
      <label className="flex flex-col gap-2">
        <span className="text-base font-medium text-ink">{t("report.searchLabel")}</span>
        <span className="relative">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-muted" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("report.searchPlaceholder")}
            className="rounded-full border-line bg-background pl-12 shadow-card"
          />
        </span>
      </label>
      {matches.length === 0 ? (
        <EmptyState message={t("empty.noResults")} />
      ) : (
        <ShowMoreList
          items={matches}
          getKey={(r) => r.id}
          render={(road) => (
            <button
              type="button"
              onClick={() => onPick(road)}
              className="flex min-h-14 w-full flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3 text-left hover:bg-state-hover"
            >
              <span className="text-lg text-ink">{road.name}</span>
              <StatusPill status={statuses.get(road.id)?.status ?? "unverified"} />
            </button>
          )}
        />
      )}
    </div>
  );
}
