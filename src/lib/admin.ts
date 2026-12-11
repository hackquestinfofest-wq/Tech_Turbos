/**
 * Pure helpers behind the volunteer queue and admin screens. No React, no I/O,
 * so they are unit-tested directly (admin.test.ts).
 */
import type { Snapshot } from "./data/seed";
import { villageStatus } from "./road-summary";
import { verificationPriority, type DerivedStatus } from "./status";
import type { Facility, Report, Road, RoadStatus } from "./types";

const DAY = 24 * 60 * 60 * 1000;

export interface RoadQueueItem {
  road: Road;
  derived: DerivedStatus;
  /** Live reports newer than the last check, newest first */
  reports: Report[];
  /** Sum of the trust-weighted evidence, rounded to one decimal */
  trust: number;
  conflict: boolean;
  /** Reports with the same status that could be merged into one */
  duplicates: Report[];
  priority: number;
}

/** Roads that need attention, highest priority first (services cut, then waiting time). */
export function roadQueue(snapshot: Snapshot, statuses: Map<string, DerivedStatus>, villageIds: string[] | "all", now: number): RoadQueueItem[] {
  return snapshot.roads
    .filter((road) => villageIds === "all" || villageIds.includes(road.villageId))
    .map((road) => {
      const derived = statuses.get(road.id)!;
      const reports = [...derived.activeReports].sort((a, b) => b.clientTimestamp - a.clientTimestamp);
      const sameStatus = (s: Report["status"]) => reports.filter((r) => r.status === s);
      const dupes = [sameStatus("blocked"), sameStatus("open")].filter((g) => g.length > 1).flatMap((g) => g.slice(1));
      return {
        road,
        derived,
        reports,
        trust: Math.round((derived.blockedScore + derived.openScore) * 10) / 10,
        conflict: derived.status === "conflicting",
        duplicates: dupes,
        priority: verificationPriority(road, derived, now),
      };
    })
    .filter((item) => item.priority > 0 || item.reports.length > 0)
    .sort((a, b) => b.priority - a.priority);
}

/** Approved services reached by this road: what is cut off if it is blocked. */
export function servicesCutBy(road: Pick<Road, "serviceIds">, facilities: Facility[]): Facility[] {
  return facilities.filter((f) => f.approved && road.serviceIds.includes(f.id));
}

export interface DashboardCounts {
  villagesOpen: number;
  villagesBlocked: number;
  villagesUnverified: number;
  activeAlerts: number;
  reports24h: number;
  volunteersOnline: number;
}

export function dashboardCounts(snapshot: Snapshot, statuses: Map<string, DerivedStatus>, villageIds: string[] | "all", now: number): DashboardCounts {
  const villages = snapshot.villages.filter((v) => villageIds === "all" || villageIds.includes(v.id));
  const byVillage = villages.map((v) =>
    villageStatus(snapshot.roads.filter((r) => r.villageId === v.id).map((r) => statuses.get(r.id)?.status ?? "unverified")),
  );
  const inScope = (villageId: string) => villages.some((v) => v.id === villageId);
  const blockedRoads = new Set(snapshot.roads.filter((r) => inScope(r.villageId) && statuses.get(r.id)?.status === "blocked").map((r) => r.id));
  return {
    villagesOpen: byVillage.filter((s) => s === "open").length,
    villagesBlocked: byVillage.filter((s) => s === "blocked").length,
    villagesUnverified: byVillage.filter((s) => s === "unverified" || s === "conflicting").length,
    activeAlerts: blockedRoads.size,
    reports24h: snapshot.reports.filter((r) => inScope(r.villageId) && now - r.clientTimestamp <= DAY).length,
    volunteersOnline: snapshot.volunteers.filter((v) => v.active && v.online && v.villageIds.some(inScope)).length,
  };
}

/** Times a road was checked: volunteer verifications and admin status changes. */
function checkTimes(snapshot: Snapshot): Map<string, number[]> {
  const times = new Map<string, number[]>();
  const add = (roadId: string, at: number) => times.set(roadId, [...(times.get(roadId) ?? []), at]);
  for (const v of snapshot.verifications) if (v.outcome !== "unable") add(v.roadId, v.at);
  for (const a of snapshot.audit) if (a.action === "status") add(a.target, a.at);
  for (const list of times.values()) list.sort((a, b) => a - b);
  return times;
}

/** For each report, when the road was next checked (null if not yet). */
function resolvedAt(snapshot: Snapshot): Map<string, number | null> {
  const checks = checkTimes(snapshot);
  return new Map(
    snapshot.reports.map((r) => [r.id, (checks.get(r.roadId) ?? []).find((t) => t >= r.clientTimestamp) ?? null]),
  );
}

/** Average minutes from a report to the road's next check. Null when nothing was checked yet. */
export function averageMinutesToVerify(snapshot: Snapshot): number | null {
  const waits = [...resolvedAt(snapshot).entries()]
    .map(([id, at]) => (at === null ? null : at - snapshot.reports.find((r) => r.id === id)!.clientTimestamp))
    .filter((w): w is number => w !== null);
  if (waits.length === 0) return null;
  return Math.round(waits.reduce((a, b) => a + b, 0) / waits.length / 60000);
}

export function resolvedPerVillage(snapshot: Snapshot): { villageId: string; name: string; resolved: number; total: number }[] {
  const resolved = resolvedAt(snapshot);
  return snapshot.villages.map((v) => {
    const reports = snapshot.reports.filter((r) => r.villageId === v.id && !r.dismissed);
    return { villageId: v.id, name: v.name, resolved: reports.filter((r) => resolved.get(r.id) !== null).length, total: reports.length };
  });
}

export function mostBlockedRoads(snapshot: Snapshot, limit = 5): { road: Road; count: number }[] {
  const counts = new Map<string, number>();
  for (const r of snapshot.reports) if (r.status === "blocked" && !r.dismissed) counts.set(r.roadId, (counts.get(r.roadId) ?? 0) + 1);
  for (const v of snapshot.verifications) if (v.outcome === "blocked") counts.set(v.roadId, (counts.get(v.roadId) ?? 0) + 1);
  return snapshot.roads
    .map((road) => ({ road, count: counts.get(road.id) ?? 0 }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

function csvCell(value: unknown): string {
  const text = value === undefined || value === null ? "" : String(value);
  // Quote everything; neutralise spreadsheet formulas.
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** Reports as CSV for the Analytics export. */
export function reportsCsv(snapshot: Snapshot): string {
  const roads = new Map(snapshot.roads.map((r) => [r.id, r.name]));
  const villages = new Map(snapshot.villages.map((v) => [v.id, v.name]));
  const resolved = resolvedAt(snapshot);
  const header = ["report_id", "village", "road", "status", "reported_at", "source", "reporter", "checked_at", "dismissed"];
  const rows = snapshot.reports.map((r) => {
    const at = resolved.get(r.id);
    return [r.id, villages.get(r.villageId), roads.get(r.roadId), r.status, new Date(r.clientTimestamp).toISOString(), r.source, r.reporterRole, at ? new Date(at).toISOString() : "", r.dismissed ? "yes" : "no"];
  });
  return [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
}

/** One "lat, lng" point, or null. */
export function parsePoint(text: string): [number, number] | null {
  const parts = text.trim().split(/[,\s]+/).map(Number);
  if (parts.length !== 2 || parts.some((n) => !Number.isFinite(n))) return null;
  const [lat, lng] = parts;
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? [lat, lng] : null;
}

/** "18.1, 73.7" lines ⇄ boundary points, for the Villages editor. */
export function parseBoundary(text: string): [number, number][] | null {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const points: [number, number][] = [];
  for (const line of lines) {
    const point = parsePoint(line);
    if (!point) return null;
    points.push(point);
  }
  return points.length === 0 || points.length >= 3 ? points : null;
}

export function formatBoundary(points: [number, number][]): string {
  return points.map(([lat, lng]) => `${lat}, ${lng}`).join("\n");
}

export type { RoadStatus };
