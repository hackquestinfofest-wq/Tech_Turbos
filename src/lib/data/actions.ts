/** Resident and responder actions ("volunteer" is the responder role id). Admin actions are in admin-actions.ts. */
import { getDeviceId, newId } from "../device";
import { getSession } from "../session";
import type { LatLng, Report, ReportedStatus, ReporterRole, Road, RoadCondition, Verification } from "../types";
import { getState } from "./store";
import { audit, write } from "./write";

export interface NewReport {
  roadId: string;
  villageId: string;
  status: ReportedStatus;
  condition?: RoadCondition;
  gps?: LatLng;
  photo?: string;
  voiceNote?: string;
  note?: string;
}

function reporterRole(hasGps: boolean): ReporterRole {
  const { role } = getSession();
  if (role === "volunteer" || role === "village_admin" || role === "super_admin") return "volunteer";
  return hasGps ? "resident_gps" : "unverified";
}

export async function submitReport(input: NewReport): Promise<Report> {
  const report: Report = {
    id: newId("rep"),
    ...input,
    clientTimestamp: Date.now(),
    deviceId: getDeviceId(),
    syncStatus: "saved",
    source: "app",
    reporterRole: reporterRole(Boolean(input.gps)),
  };
  const { syncStatus: _local, ...payload } = report;
  void _local;
  await write({
    kind: "report",
    recordId: report.id,
    payload,
    clientTimestamp: report.clientTimestamp,
    apply: (s) => ({ ...s, reports: [report, ...s.reports] }),
  });
  return report;
}

/**
 * A trained responder's check on the ground (SPEC.md › USERS AND ROLES).
 * "Blocked" applies at once. "Open" waits for the panchayat's approval.
 */
export async function submitVerification(roadId: string, outcome: Verification["outcome"], note?: string) {
  const road = getState().snapshot.roads.find((r) => r.id === roadId);
  if (!road) return null;
  const session = getSession();
  const now = Date.now();
  const v: Verification = {
    id: newId("ver"),
    roadId,
    villageId: road.villageId,
    volunteerUid: session.uid ?? getDeviceId(),
    outcome,
    note: note || undefined,
    at: now,
    deviceId: getDeviceId(),
  };
  const checked = outcome !== "unable";
  await write({
    kind: "verification",
    recordId: v.id,
    payload: { ...v },
    apply: (s) => ({
      ...s,
      verifications: [v, ...s.verifications],
      roads: checked ? s.roads.map((r) => (r.id === roadId ? { ...r, ...roadPatch(outcome, now, v.volunteerUid) } : r)) : s.roads,
    }),
    auditEntry: checked
      ? audit(outcome === "open" ? "openRequested" : "status", roadId, road.villageId, road.verifiedStatus ?? "unverified", outcome)
      : undefined,
  });
  return v;
}

/** What a responder's check changes on the road. */
export function roadPatch(outcome: "open" | "blocked", at: number, by: string): Partial<Road> {
  return outcome === "open"
    ? { pendingOpenAt: at, pendingOpenBy: by }
    : { verifiedStatus: "blocked", verifiedAt: at, verifiedBy: by, pendingOpenAt: null, pendingOpenBy: null };
}

const ROUTE_CHECKS_KEY = "sl-route-checks";

export function requestedRouteChecks(): string[] {
  try {
    return JSON.parse(localStorage.getItem(ROUTE_CHECKS_KEY) ?? "[]");
  } catch {
    return [];
  }
}

/** "Check this route": asks a responder to verify every road on it. */
export async function requestRouteCheck(routeId: string, roadIds: string[], villageId: string) {
  const id = newId("rc");
  try {
    localStorage.setItem(ROUTE_CHECKS_KEY, JSON.stringify([...requestedRouteChecks(), routeId]));
  } catch {
    /* ignore */
  }
  await write({
    kind: "routeCheck",
    recordId: id,
    payload: { id, routeId, roadIds, villageId, at: Date.now() },
    apply: (s) => s,
  });
}
