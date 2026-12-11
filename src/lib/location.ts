"use client";
import { useSyncExternalStore } from "react";
import { nearestVillage } from "./data/goa-places";
import { getState } from "./data/store";
import { getSession, setSession } from "./session";
import type { LatLng } from "./types";

/**
 * The device's GPS position. The nearest village becomes "my village"
 * automatically: there is no village picker.
 */
export type Here = { at: LatLng; accuracyM: number; time: number } | null;
export type LocateState = "idle" | "finding" | "found" | "denied" | "unavailable";

let here: Here = null;
let status: LocateState = "idle";
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function adopt(at: LatLng) {
  const v = nearestVillage(getState().snapshot.villages, at);
  // "My village" follows the GPS and comes first; the other villages a staff role looks after stay.
  if (!v) return;
  const { villages } = getSession();
  setSession({ villageId: v.id, villages: [v.id, ...villages.filter((id) => id !== v.id)] });
}

/** Asks the device for its position once, then picks the nearest village. */
export function locate() {
  if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
    status = "unavailable";
    return emit();
  }
  status = "finding";
  emit();
  navigator.geolocation.getCurrentPosition(
    (p) => {
      here = { at: [p.coords.latitude, p.coords.longitude], accuracyM: p.coords.accuracy, time: p.timestamp };
      status = "found";
      adopt(here.at);
      emit();
    },
    () => {
      status = "denied";
      emit();
    },
    { enableHighAccuracy: true, timeout: 20_000, maximumAge: 60_000 },
  );
}

/** Re-run the village choice once more villages are loaded. */
export function readoptVillage() {
  if (here) adopt(here.at);
}

const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l));
export const useHere = () => useSyncExternalStore(subscribe, () => here, () => null);
export const useLocateState = () => useSyncExternalStore(subscribe, () => status, () => "idle" as LocateState);

/** For tests */
export function setHere(h: Here) {
  here = h;
  emit();
}
