"use client";
import { useMemo } from "react";
import { useAppState } from "@/lib/data/store";
import { deriveRoadStatus, type DerivedStatus } from "@/lib/status";
import type { RoadStatus } from "@/lib/types";
import { useNow } from "./useRelativeTime";

/** Derived status for every road, recomputed when data changes or each minute. */
export function useRoadStatuses(): Map<string, DerivedStatus> {
  const roads = useAppState((s) => s.snapshot.roads);
  const reports = useAppState((s) => s.snapshot.reports);
  const now = useNow();
  return useMemo(() => new Map(roads.map((r) => [r.id, deriveRoadStatus(r, reports, now)])), [roads, reports, now]);
}

/** Village summary: blocked if any road is blocked, unverified if any is unsure. */
export function villageStatus(statuses: RoadStatus[]): RoadStatus {
  if (statuses.includes("blocked")) return "blocked";
  if (statuses.some((s) => s === "unverified" || s === "conflicting")) return "unverified";
  return "open";
}
