/**
 * Shared write path: apply a change to the local snapshot, record any status
 * changes as alerts, and put the write in the outbox for the sync engine.
 */
import { getDeviceId, newId } from "../device";
import { enqueue, type OutboxEntry, type OutboxKind } from "../offline/outbox";
import { getSession } from "../session";
import { deriveRoadStatus } from "../status";
import type { AuditEntry, RoadStatus, StatusAlert } from "../types";
import { flush } from "../sync/engine";
import type { Snapshot } from "./seed";
import { flushSnapshot, getState, refreshOutbox, updateSnapshot } from "./store";

function statuses(s: Snapshot, now: number): Map<string, RoadStatus> {
  return new Map(s.roads.map((r) => [r.id, deriveRoadStatus(r, s.reports, now).status]));
}

const ALERT_KIND: Record<RoadStatus, StatusAlert["kind"]> = {
  blocked: "blocked",
  open: "opened",
  conflicting: "conflict",
  unverified: "unverified",
};

/**
 * In sample mode alerts are produced here. With Firebase, the
 * onRoadStatusChange Cloud Function writes them (see functions/src/alerts.ts).
 */
function withStatusAlerts(before: Snapshot, after: Snapshot, now: number): Snapshot {
  if (!getState().demo) return after;
  const a = statuses(before, now);
  const b = statuses(after, now);
  const alerts: StatusAlert[] = [];
  for (const road of after.roads) {
    const next = b.get(road.id)!;
    if (a.get(road.id) !== next) {
      alerts.push({ id: newId("al"), villageId: road.villageId, roadId: road.id, kind: ALERT_KIND[next], at: now });
    }
  }
  return alerts.length ? { ...after, alerts: [...alerts, ...after.alerts] } : after;
}

export function audit(action: string, target: string, villageId: string, from?: string, to?: string): AuditEntry {
  const session = getSession();
  return {
    id: newId("au"),
    villageId,
    actorUid: session.uid ?? getDeviceId(),
    actorName: session.displayName ?? session.role,
    action,
    target,
    from,
    to,
    at: Date.now(),
  };
}

export interface WriteOptions {
  /** Keep an outbox id from another phone (courier import), so it is never added twice */
  id?: string;
  kind: OutboxKind;
  recordId: string;
  payload: Record<string, unknown>;
  apply: (s: Snapshot) => Snapshot;
  auditEntry?: AuditEntry;
  via?: OutboxEntry["via"];
  clientTimestamp?: number;
  deviceId?: string;
}

export async function write(opts: WriteOptions): Promise<OutboxEntry> {
  const now = Date.now();
  updateSnapshot((s) => {
    let next = opts.apply(s);
    if (opts.auditEntry) next = { ...next, audit: [opts.auditEntry, ...next.audit] };
    return withStatusAlerts(s, next, now);
  });
  const entry: OutboxEntry = {
    id: opts.id ?? newId("ob"),
    kind: opts.kind,
    recordId: opts.recordId,
    payload: opts.payload,
    clientTimestamp: opts.clientTimestamp ?? now,
    deviceId: opts.deviceId ?? getDeviceId(),
    syncStatus: "saved",
    attempts: 0,
    via: opts.via ?? "app",
    ...(opts.auditEntry ? { audit: opts.auditEntry } : {}),
  };
  // Save the change and the outbox entry before returning, so a reload or a
  // closed tab right after a tap never loses what the person just did.
  await flushSnapshot();
  await enqueue(entry);
  await refreshOutbox();
  void flush();
  return entry;
}
