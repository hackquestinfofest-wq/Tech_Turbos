"use client";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { HUB_CHANGED, findHub, type Hub } from "./hub";
import { loadPack, type LatLng, type Pack } from "./pack";
import { SAMPLE_ZONES, blockedEdges } from "./zones";

export type PackState = { status: "loading" } | { status: "missing" } | { status: "ready"; pack: Pack; blocked: Uint8Array };

let blockedCache: Uint8Array | null = null;

/** The installed map pack, plus which road pieces the danger zones close. */
export function usePack(): PackState {
  const [state, setState] = useState<PackState>({ status: "loading" });
  useEffect(() => {
    let live = true;
    loadPack().then(
      (pack) => {
        blockedCache ??= blockedEdges(pack.graph, SAMPLE_ZONES);
        if (live) setState({ status: "ready", pack, blocked: blockedCache });
      },
      () => live && setState({ status: "missing" }),
    );
    return () => {
      live = false;
    };
  }, []);
  return state;
}

export interface Fix {
  at: LatLng;
  accuracyM: number;
  time: number;
  /** true when this is the last saved position, not a fresh fix */
  stale: boolean;
  practice: boolean;
}

const LAST = "sl-sim-last-fix";
/** Practice position: Valpoi market, Sattari (never sent as a real SOS). */
export const PRACTICE_AT: LatLng = [15.535, 74.142];

const CHANGE = "sl-sim-local";
const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  window.addEventListener(CHANGE, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(CHANGE, cb);
  };
};

/** A value kept in this browser's storage, shared live across components and tabs. */
export function useLocalValue(key: string): [string | null, (v: string | null) => void] {
  const value = useSyncExternalStore(subscribe, () => localStorage.getItem(key), () => null);
  const set = useMemo(
    () => (v: string | null) => {
      if (v === null) localStorage.removeItem(key);
      else localStorage.setItem(key, v);
      window.dispatchEvent(new Event(CHANGE));
    },
    [key],
  );
  return [value, set];
}

function parseFix(raw: string | null): Fix | null {
  try {
    const f = raw ? JSON.parse(raw) : null;
    return f ? { ...f, stale: true, practice: false } : null;
  } catch {
    return null;
  }
}

/** Watches GPS. Falls back to the last saved position (marked stale). */
export function usePosition(practice: boolean): { fix: Fix | null; denied: boolean } {
  const [live, setLive] = useState<Fix | null>(null);
  const [denied, setDenied] = useState(false);
  const [stored, setStored] = useLocalValue(LAST);
  useEffect(() => {
    if (practice || !("geolocation" in navigator)) return;
    const id = navigator.geolocation.watchPosition(
      (p) => {
        const f = { at: [p.coords.latitude, p.coords.longitude] as LatLng, accuracyM: p.coords.accuracy, time: p.timestamp, stale: false, practice: false };
        setStored(JSON.stringify(f));
        setDenied(false);
        setLive(f);
      },
      () => setDenied(true),
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 20_000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [practice, setStored]);
  const practiceFix = useMemo<Fix>(() => ({ at: PRACTICE_AT, accuracyM: 5, time: 0, stale: false, practice: true }), []);
  const last = useMemo(() => parseFix(stored), [stored]);
  if (practice) return { fix: practiceFix, denied: false };
  return { fix: live ?? last, denied };
}

/** Finds the hub once per page. */
export function useHub(): Hub | null {
  const [hub, setHub] = useState<Hub | null>(null);
  useEffect(() => {
    const look = () => void findHub().then(setHub);
    look();
    window.addEventListener(HUB_CHANGED, look);
    return () => window.removeEventListener(HUB_CHANGED, look);
  }, []);
  return hub;
}

/** Re-renders every `ms` so "x minutes ago" stays current. */
export function useNow(ms = 30_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

/** "Practice mode" switch, kept on this phone. */
export function usePractice(): [boolean, (v: boolean) => void] {
  const [raw, set] = useLocalValue("sl-sim-practice");
  return useMemo(() => [raw === "1", (v: boolean) => set(v ? "1" : "0")], [raw, set]);
}
