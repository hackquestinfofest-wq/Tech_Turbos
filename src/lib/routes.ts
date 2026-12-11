/** Alternate-route facts shown to residents. Pure functions, unit tested. */
import { lineKm } from "./geo";
import type { DerivedStatus } from "./status";
import type { AlternateRoute } from "./types";

export type Safety = "safe" | "caution" | "unsafe";
/** Average speed on village roads, for a time estimate. */
export const AVG_KMH = 25;

export function routeFacts(route: AlternateRoute, statuses: Map<string, DerivedStatus>) {
  const km = lineKm(route.geometry);
  const roadStatuses = route.roadIds.map((id) => statuses.get(id)?.status ?? "unverified");
  const safety: Safety = roadStatuses.includes("blocked")
    ? "unsafe"
    : roadStatuses.every((s) => s === "open")
      ? "safe"
      : "caution";
  const lastCheckedAt = Math.min(...route.roadIds.map((id) => statuses.get(id)?.lastCheckedAt ?? 0)) || null;
  return { km: Math.round(km * 10) / 10, minutes: Math.max(1, Math.round((km / AVG_KMH) * 60)), safety, lastCheckedAt };
}

/** Up to 3 routes, safest and shortest first. */
export function rankRoutes(routes: AlternateRoute[], statuses: Map<string, DerivedStatus>) {
  const order: Record<Safety, number> = { safe: 0, caution: 1, unsafe: 2 };
  return routes
    .map((r) => ({ route: r, ...routeFacts(r, statuses) }))
    .sort((a, b) => order[a.safety] - order[b.safety] || a.km - b.km)
    .slice(0, 3);
}
