import type { RoadStatus } from "./types";

/** Village summary: blocked if any road is blocked, unverified if any is unsure. */
export function villageStatus(statuses: RoadStatus[]): RoadStatus {
  if (statuses.includes("blocked")) return "blocked";
  if (statuses.some((s) => s === "unverified" || s === "conflicting")) return "unverified";
  return "open";
}
