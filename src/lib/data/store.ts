/**
 * App state kept on the phone. Components read it with useAppState(); every
 * change is saved to IndexedDB so the app starts offline with the last data.
 */
import { useSyncExternalStore } from "react";
import { createSeed, type Snapshot } from "./seed";
import { getDb } from "../offline/db";
import { listOutbox, type OutboxEntry } from "../offline/outbox";

export interface AppState {
  ready: boolean;
  snapshot: Snapshot;
  outbox: OutboxEntry[];
  /** True when running on sample data (no Firebase project configured) */
  demo: boolean;
  /** Last time data arrived from the server or the seed */
  refreshedAt: number;
}

const EMPTY: Snapshot = {
  villages: [], roads: [], facilities: [], reports: [], verifications: [], alerts: [],
  routes: [], audit: [], volunteers: [], alertRules: [], notificationLog: [], conflicts: [],
};

/** What the static HTML was rendered with; used for hydration so it always matches. */
const SERVER_STATE: AppState = { ready: false, snapshot: EMPTY, outbox: [], demo: true, refreshedAt: 0 };
let state: AppState = SERVER_STATE;
const listeners = new Set<() => void>();
let persistTimer: ReturnType<typeof setTimeout> | null = null;

function emit() {
  for (const l of listeners) l();
}

export function getState() {
  return state;
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setState(patch: Partial<AppState>) {
  state = { ...state, ...patch };
  emit();
}

/** Change the snapshot and save it on the phone (batched: live updates can arrive in bursts). */
export function updateSnapshot(fn: (s: Snapshot) => Snapshot) {
  setState({ snapshot: fn(state.snapshot) });
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => void persistSnapshot(), 150);
}

/** Save now, cancelling any pending delayed save. Used after a user's own change. */
export async function flushSnapshot() {
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = null;
  await persistSnapshot();
}

export async function persistSnapshot() {
  const db = await getDb();
  await db.put("snapshot", state.snapshot, "current");
}

export async function refreshOutbox() {
  setState({ outbox: await listOutbox() });
}

/** Load from IndexedDB, falling back to the sample seed on first run. */
export async function hydrate(opts: { demo: boolean }) {
  const db = await getDb();
  let snapshot = await db.get("snapshot", "current");
  if (!snapshot && opts.demo) {
    snapshot = createSeed();
    await db.put("snapshot", snapshot, "current");
  }
  setState({
    ready: true,
    demo: opts.demo,
    // Fill in collections added in later versions of the app.
    snapshot: { ...EMPTY, ...snapshot },
    outbox: await listOutbox(),
    refreshedAt: Date.now(),
  });
}

/** For tests */
export function resetStore(snapshot: Snapshot = EMPTY) {
  state = { ready: true, snapshot, outbox: [], demo: true, refreshedAt: Date.now() };
  emit();
}

export function useAppState<T>(select: (s: AppState) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => select(state),
    () => select(SERVER_STATE),
  );
}
