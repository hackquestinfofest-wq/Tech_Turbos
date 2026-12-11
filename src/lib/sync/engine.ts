/**
 * Sync engine (SPEC.md › OFFLINE AND SYNC, layer 1).
 * Sends outbox entries oldest-first whenever there is signal. Status flow:
 *   saved (on phone) → queued (being sent) → synced | conflict
 * A failed send goes back to "saved" and is retried later. Nothing is lost.
 */
import { logError } from "../monitor";
import { pendingEntries, updateEntry, type OutboxEntry } from "../offline/outbox";
import { refreshOutbox, updateSnapshot } from "../data/store";
import type { SyncStatus } from "../types";
import type { Uplink } from "./uplink";

let uplink: Uplink | null = null;
let flushing: Promise<void> | null = null;
let timer: ReturnType<typeof setInterval> | null = null;

export function setUplink(u: Uplink) {
  uplink = u;
}

/** Mirror an entry's status onto the record the user sees (e.g. their report). */
function markRecord(entry: OutboxEntry, syncStatus: SyncStatus) {
  if (entry.kind !== "report") return;
  updateSnapshot((s) => ({
    ...s,
    reports: s.reports.map((r) => (r.id === entry.recordId ? { ...r, syncStatus } : r)),
  }));
}

async function setStatus(entry: OutboxEntry, syncStatus: SyncStatus, extra: Partial<OutboxEntry> = {}) {
  await updateEntry(entry.id, { syncStatus, ...extra });
  markRecord(entry, syncStatus);
}

async function runFlush() {
  if (!uplink || (typeof navigator !== "undefined" && !navigator.onLine)) return;
  const entries = await pendingEntries();
  for (const entry of entries) {
    await setStatus(entry, "queued");
    await refreshOutbox();
    try {
      const result = await uplink.send(entry);
      await setStatus(entry, result === "conflict" ? "conflict" : "synced", { attempts: entry.attempts + 1 });
    } catch (error) {
      await setStatus(entry, "saved", { attempts: entry.attempts + 1 });
      logError(error, { where: "sync.flush", kind: entry.kind });
      break; // keep order: try the rest on the next attempt
    }
  }
  await refreshOutbox();
}

/** Send everything waiting. Safe to call often; runs one flush at a time. */
export function flush(): Promise<void> {
  if (!flushing) {
    flushing = runFlush().finally(() => {
      flushing = null;
    });
  }
  return flushing;
}

export function startSync(u: Uplink, intervalMs = 30_000) {
  setUplink(u);
  if (typeof window === "undefined" || timer) return;
  window.addEventListener("online", () => void flush());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void flush();
  });
  timer = setInterval(() => void flush(), intervalMs);
  void flush();
}
