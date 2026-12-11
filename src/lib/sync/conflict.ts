/**
 * Late changes. A road change or volunteer check made before the road's
 * latest verified check must not overwrite it; it becomes a conflict record.
 */
import type { OutboxEntry } from "../offline/outbox";
import type { ConflictRecord } from "../types";

/** The moment a change describes: a check's own time, otherwise when it was made on the phone. */
export function changeTime(entry: OutboxEntry): number {
  const p = entry.payload as { at?: unknown; verifiedAt?: unknown };
  const at = p.at ?? p.verifiedAt;
  return typeof at === "number" ? at : entry.clientTimestamp;
}

export function isLate(entry: OutboxEntry, serverVerifiedAt: number | null | undefined): boolean {
  return typeof serverVerifiedAt === "number" && serverVerifiedAt > changeTime(entry);
}

/**
 * The road whose verified status this change sets, or null. Only status
 * changes can conflict; edits to a road's name or services always apply.
 */
export function roadIdOf(entry: OutboxEntry): string | null {
  if (entry.kind === "roadUpdate") return "verifiedStatus" in entry.payload ? entry.recordId : null;
  if (entry.kind === "verification") {
    const p = entry.payload as { roadId?: unknown; outcome?: unknown };
    return p.outcome === "unable" || typeof p.roadId !== "string" ? null : p.roadId;
  }
  return null;
}

export function conflictRecord(
  entry: OutboxEntry,
  serverVerifiedAt: number,
  reporterUid: string | null,
  now = Date.now(),
): ConflictRecord {
  const p = entry.payload as { villageId?: unknown; outcome?: unknown; verifiedStatus?: unknown };
  return {
    id: entry.id,
    kind: entry.kind === "verification" ? "verification" : "roadUpdate",
    roadId: roadIdOf(entry) ?? entry.recordId,
    villageId: typeof p.villageId === "string" ? p.villageId : "",
    claimed: String(p.outcome ?? p.verifiedStatus ?? "changed"),
    clientTimestamp: entry.clientTimestamp,
    deviceId: entry.deviceId,
    serverVerifiedAt,
    detectedAt: now,
    reporterUid,
  };
}
