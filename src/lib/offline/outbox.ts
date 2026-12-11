/**
 * The outbox: every write is saved here first, then sent by the sync engine.
 * Each entry carries a client timestamp, a device id and a sync status.
 */
import type { AuditEntry, SyncStatus } from "../types";
import { getDb } from "./db";

export type OutboxKind =
  | "report"
  | "verification"
  | "routeCheck"
  | "roadUpdate"
  | "reportUpdate"
  | "facilityUpdate"
  | "villageUpdate"
  | "volunteerUpdate"
  | "alertRuleUpdate";

export interface OutboxEntry {
  id: string;
  kind: OutboxKind;
  /** Id of the record this write is about, e.g. the report id */
  recordId: string;
  payload: Record<string, unknown>;
  clientTimestamp: number;
  deviceId: string;
  syncStatus: SyncStatus;
  attempts: number;
  /** Audit record written to the server together with this change */
  audit?: AuditEntry;
  /** How the entry reached this phone */
  via?: "app" | "courier" | "nearby" | "hub";
  /** Set when this entry was saved into a courier file, so a copy may arrive by another route */
  exportedAt?: number;
}

export async function enqueue(entry: OutboxEntry) {
  await (await getDb()).put("outbox", entry);
}

export async function listOutbox(): Promise<OutboxEntry[]> {
  const all = await (await getDb()).getAll("outbox");
  return all.sort((a, b) => a.clientTimestamp - b.clientTimestamp);
}

export async function pendingEntries(): Promise<OutboxEntry[]> {
  return (await listOutbox()).filter((e) => e.syncStatus === "saved" || e.syncStatus === "queued");
}

export async function updateEntry(id: string, patch: Partial<OutboxEntry>) {
  const db = await getDb();
  const current = await db.get("outbox", id);
  if (current) await db.put("outbox", { ...current, ...patch });
}

export async function hasEntry(id: string) {
  return (await (await getDb()).get("outbox", id)) !== undefined;
}
