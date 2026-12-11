/**
 * Road status derivation (SPEC.md › OFFLINE AND SYNC, ML).
 * - A verified status is the baseline.
 * - Reports older than the verified check are "late": shown, never applied.
 * - Newer reports are weighed by trust (volunteer 3, GPS resident 2,
 *   unverified 1) with a 3-hour half-life.
 * - Opposing reports of similar weight make the road "conflicting" until a
 *   volunteer checks it. Conflicts are kept, never discarded.
 */
import type { Report, ReporterRole, Road, RoadStatus } from "./types";

export const TRUST_WEIGHTS: Record<ReporterRole, number> = {
  volunteer: 3,
  resident_gps: 2,
  unverified: 1,
};
export const HALF_LIFE_MS = 3 * 60 * 60 * 1000;
/** Weighted "blocked" evidence needed to show red without a volunteer check. */
export const BLOCKED_THRESHOLD = 2.5;
/** Minority side at or above this share of the majority means conflict. */
export const CONFLICT_RATIO = 0.4;

export function reportWeight(report: Report, now: number): number {
  const age = Math.max(0, now - report.clientTimestamp);
  return TRUST_WEIGHTS[report.reporterRole] * Math.pow(0.5, age / HALF_LIFE_MS);
}

export interface DerivedStatus {
  status: RoadStatus;
  /** Most recent time anyone checked or reported this road */
  lastCheckedAt: number | null;
  /** True when the status comes from a volunteer/admin check */
  verified: boolean;
  /** Reports that arrived late (older than the verified check) */
  lateReports: Report[];
  /** Reports newer than the verified check that are being weighed */
  activeReports: Report[];
  blockedScore: number;
  openScore: number;
}

function isLive(r: Report) {
  return !r.dismissed && !r.mergedInto;
}

export function deriveRoadStatus(road: Road, allReports: Report[], now = Date.now()): DerivedStatus {
  const reports = allReports.filter((r) => r.roadId === road.id && isLive(r));
  const verifiedAt = road.verifiedAt ?? -Infinity;
  const lateReports = reports.filter((r) => r.clientTimestamp <= verifiedAt);
  const activeReports = reports.filter((r) => r.clientTimestamp > verifiedAt);

  let blockedScore = 0;
  let openScore = 0;
  for (const r of activeReports) {
    if (r.status === "blocked") blockedScore += reportWeight(r, now);
    else openScore += reportWeight(r, now);
  }

  const times = [road.verifiedAt ?? 0, ...activeReports.map((r) => r.clientTimestamp)];
  const lastCheckedAt = Math.max(...times) || null;
  const base = { lastCheckedAt, lateReports, activeReports, blockedScore, openScore };

  // A volunteer report newer than the last check counts as a fresh verification.
  const latestVolunteer = activeReports
    .filter((r) => r.reporterRole === "volunteer")
    .sort((a, b) => b.clientTimestamp - a.clientTimestamp)[0];
  const baseline = latestVolunteer?.status ?? road.verifiedStatus;

  if (activeReports.length === 0) {
    return { ...base, status: road.verifiedStatus ?? "unverified", verified: road.verifiedStatus !== null };
  }

  const high = Math.max(blockedScore, openScore);
  const low = Math.min(blockedScore, openScore);
  if (low > 0 && low / high >= CONFLICT_RATIO) {
    return { ...base, status: "conflicting", verified: false };
  }

  const leading = blockedScore >= openScore ? "blocked" : "open";
  if (leading === baseline) {
    return { ...base, status: leading, verified: true };
  }
  // Safety first: enough trusted "blocked" evidence shows red before a check.
  if (leading === "blocked" && blockedScore >= BLOCKED_THRESHOLD) {
    return { ...base, status: "blocked", verified: false };
  }
  return { ...base, status: "unverified", verified: false };
}

/** Priority for the volunteer queue: services cut, then waiting time. */
export function verificationPriority(road: Road, derived: DerivedStatus, now = Date.now()): number {
  const oldest = derived.activeReports.reduce((m, r) => Math.min(m, r.clientTimestamp), now);
  const hoursWaiting = (now - oldest) / (60 * 60 * 1000);
  const needsCheck = derived.status === "conflicting" || !derived.verified ? 1 : 0;
  return needsCheck * (road.serviceIds.length * 10 + hoursWaiting);
}
