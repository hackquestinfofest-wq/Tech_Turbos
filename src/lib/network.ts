/**
 * Network and sync state (SPEC.md › NETWORK STATE).
 *  - offline: reports waiting on this phone only
 *  - village: every waiting report has also left this phone (shared to
 *             another phone or carried in a reports file)
 *  - hub:     nothing waiting; the hub has everything from this phone
 * "Online extra" is separate: a connection exists, so optional online
 * features may run. The core never needs it.
 * Until the village hub is built, the app's server stands in for the hub
 * (DECISIONS.md).
 */
import { useSyncExternalStore } from "react";
import { useAppState } from "./data/store";
import type { OutboxEntry } from "./offline/outbox";

export type NetworkState = "online" | "offline";
export type SyncState = "offline" | "village" | "hub";

export function readNetworkState(): NetworkState {
  if (typeof navigator === "undefined") return "online";
  return navigator.onLine ? "online" : "offline";
}

function subscribe(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

export function useNetworkState(): NetworkState {
  return useSyncExternalStore(subscribe, readNetworkState, () => "online");
}

/** Where this phone's waiting reports have got to. */
export function syncState(outbox: OutboxEntry[]): SyncState {
  const waiting = outbox.filter((e) => e.syncStatus === "saved" || e.syncStatus === "queued");
  if (!waiting.length) return "hub";
  const shared = (e: OutboxEntry) => (e.via !== undefined && e.via !== "app") || e.exportedAt !== undefined;
  return waiting.every(shared) ? "village" : "offline";
}

export function useSyncState(): SyncState {
  return syncState(useAppState((s) => s.outbox));
}
