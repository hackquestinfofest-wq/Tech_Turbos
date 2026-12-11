/**
 * Other-road facts shown to residents. Pure functions, unit tested.
 * Safety rule (SPEC.md › SAFETY RULES 3): a route is offered to residents only
 * when every road on it is responder-checked open. Nothing is ever called "safe".
 */
import { lineKm } from "./geo";
import type { DerivedStatus } from "./status";
import type { AlternateRoute } from "./types";

export type Safety = "checked" | "notChecked" | "blocked";
/** Average speed on village roads, for a time estimate. */
export const AVG_KMH = 25;

export function routeFacts(route: AlternateRoute, statuses: Map<string, DerivedStatus>) {
  const km = lineKm(route.geometry);
  const roads = route.roadIds.map((id) => statuses.get(id));
  const safety: Safety = roads.some((d) => d?.status === "blocked")
    ? "blocked"
    : roads.every((d) => d?.status === "open" && d.verified)
      ? "checked"
      : "notChecked";
  const lastCheckedAt = Math.min(...route.roadIds.map((id) => statuses.get(id)?.lastCheckedAt ?? 0)) || null;
  return { km: Math.round(km * 10) / 10, minutes: Math.max(1, Math.round((km / AVG_KMH) * 60)), safety, lastCheckedAt };
}

/** Up to 3 routes, checked ones first, then shortest. */
export function rankRoutes(routes: AlternateRoute[], statuses: Map<string, DerivedStatus>) {
  const order: Record<Safety, number> = { checked: 0, notChecked: 1, blocked: 2 };
  return routes
    .map((r) => ({ route: r, ...routeFacts(r, statuses) }))
    .sort((a, b) => order[a.safety] - order[b.safety] || a.km - b.km)
    .slice(0, 3);
}
