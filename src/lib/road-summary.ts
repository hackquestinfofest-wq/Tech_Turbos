import type { RoadStatus } from "./types";

/** Village summary: blocked if any road is blocked, unverified if any is unsure. */
export function villageStatus(statuses: RoadStatus[]): RoadStatus {
  // No road on record means nobody has checked: never call that "open".
  if (statuses.length === 0) return "unverified";
  if (statuses.includes("blocked")) return "blocked";
  if (statuses.some((s) => s === "unverified" || s === "conflicting")) return "unverified";
  return "open";
}
