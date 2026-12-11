/**
 * Network state shown in the top bar and the Home banner.
 *  - online:  the browser has a connection
 *  - sms:     connected, but data is too slow to use (2G "slow-2g"); people
 *             can still report by SMS (see DECISIONS.md)
 *  - offline: no connection; everything is saved on the phone
 */
import { useSyncExternalStore } from "react";

export type NetworkState = "online" | "offline" | "sms";

type Connection = { effectiveType?: string; addEventListener?: (t: string, f: () => void) => void; removeEventListener?: (t: string, f: () => void) => void };

function connection(): Connection | undefined {
  return (navigator as Navigator & { connection?: Connection }).connection;
}

export function readNetworkState(): NetworkState {
  if (typeof navigator === "undefined") return "online";
  if (!navigator.onLine) return "offline";
  if (connection()?.effectiveType === "slow-2g") return "sms";
  return "online";
}

function subscribe(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  connection()?.addEventListener?.("change", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
    connection()?.removeEventListener?.("change", cb);
  };
}

export function useNetworkState(): NetworkState {
  return useSyncExternalStore(subscribe, readNetworkState, () => "online");
}
