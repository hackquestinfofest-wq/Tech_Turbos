/**
 * Courier bundle (SPEC.md › OFFLINE AND SYNC, layer 5): reports waiting on a
 * phone, saved to a JSON file that someone carries to a place with signal.
 * The same format is used for phone-to-phone sharing (layers.ts).
 *
 * A file can come from anyone, so importing is strict:
 *  - only reports and route-check requests are carried, never admin changes
 *    or volunteer checks (those must be sent by the person who made them);
 *  - every field is checked and copied by name; unknown fields are dropped;
 *  - carried reports count as "unverified" (the lowest trust), because a file
 *    cannot prove who wrote it. A volunteer check settles the road.
 */
import type { OutboxEntry } from "../offline/outbox";
import { CONDITIONS, type LatLng, type RoadCondition } from "../types";

export const BUNDLE_FORMAT = "saarthilink-bundle";
export const BUNDLE_VERSION = 1;
export const MAX_BUNDLE_BYTES = 10 * 1024 * 1024;
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const CLOCK_SLACK_MS = 10 * 60 * 1000;
const MAX_PHOTO = 600_000;
const MAX_VOICE = 1_500_000;

export const CARRIED_KINDS = ["report", "routeCheck"] as const;
export type CarriedKind = (typeof CARRIED_KINDS)[number];

export interface BundleEntry {
  /** The outbox id on the phone that made it; keeps imports from repeating */
  id: string;
  kind: CarriedKind;
  recordId: string;
  payload: Record<string, unknown>;
  clientTimestamp: number;
  deviceId: string;
}

export interface Bundle {
  format: typeof BUNDLE_FORMAT;
  version: typeof BUNDLE_VERSION;
  createdAt: number;
  /** The phone that saved the file */
  fromDevice: string;
  entries: BundleEntry[];
}

export function isCarried(entry: OutboxEntry): boolean {
  return (CARRIED_KINDS as readonly string[]).includes(entry.kind) && (entry.syncStatus === "saved" || entry.syncStatus === "queued");
}

export function buildBundle(outbox: OutboxEntry[], fromDevice: string, now = Date.now()): Bundle {
  return {
    format: BUNDLE_FORMAT,
    version: BUNDLE_VERSION,
    createdAt: now,
    fromDevice,
    entries: outbox.filter(isCarried).map((e) => ({
      id: e.id,
      kind: e.kind as CarriedKind,
      recordId: e.recordId,
      payload: e.payload,
      clientTimestamp: e.clientTimestamp,
      deviceId: e.deviceId,
    })),
  };
}

export function bundleFileName(now = new Date()) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `saarthilink-reports-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}.json`;
}

export interface KnownPlaces {
  roadIds: Set<string>;
  villageIds: Set<string>;
}

const ID = /^[\w-]{1,80}$/;
const isId = (v: unknown): v is string => typeof v === "string" && ID.test(v);
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const shortText = (v: unknown, max: number) => (typeof v === "string" && v.length <= max ? v : undefined);
const dataUrl = (v: unknown, type: string, max: number) =>
  typeof v === "string" && v.startsWith(`data:${type}/`) && v.length <= max ? v : undefined;

function cleanReport(p: Record<string, unknown>, e: { recordId: string; clientTimestamp: number; deviceId: string }, known: KnownPlaces) {
  if (!isId(p.roadId) || !known.roadIds.has(p.roadId)) return null;
  if (!isId(p.villageId) || !known.villageIds.has(p.villageId)) return null;
  if (p.status !== "open" && p.status !== "blocked") return null;
  const gps = Array.isArray(p.gps) && p.gps.length === 2 && p.gps.every(isNum) ? (p.gps as LatLng) : undefined;
  const optional = {
    gps,
    note: shortText(p.note, 500),
    condition: CONDITIONS.includes(p.condition as RoadCondition) ? (p.condition as RoadCondition) : undefined,
    photo: dataUrl(p.photo, "image", MAX_PHOTO),
    voiceNote: dataUrl(p.voiceNote, "audio", MAX_VOICE),
  };
  return {
    id: e.recordId,
    roadId: p.roadId,
    villageId: p.villageId,
    status: p.status,
    clientTimestamp: e.clientTimestamp,
    deviceId: e.deviceId,
    source: "courier",
    reporterRole: "unverified",
    ...Object.fromEntries(Object.entries(optional).filter(([, v]) => v !== undefined)),
  };
}

function cleanRouteCheck(p: Record<string, unknown>, e: { recordId: string }, known: KnownPlaces) {
  if (!isId(p.villageId) || !known.villageIds.has(p.villageId)) return null;
  if (!Array.isArray(p.roadIds) || p.roadIds.length === 0 || p.roadIds.length > 20) return null;
  if (!p.roadIds.every((id) => isId(id) && known.roadIds.has(id))) return null;
  if (!isId(p.routeId) || !isNum(p.at)) return null;
  return { id: e.recordId, routeId: p.routeId, roadIds: p.roadIds as string[], villageId: p.villageId, at: p.at };
}

/** Reads a file's text. Returns null when it is not a SaarthiLink file at all. */
export function parseBundle(text: string, known: KnownPlaces, now = Date.now()): { entries: BundleEntry[]; skipped: number } | null {
  if (text.length > MAX_BUNDLE_BYTES) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  const b = raw as Partial<Bundle>;
  if (!b || b.format !== BUNDLE_FORMAT || b.version !== BUNDLE_VERSION || !Array.isArray(b.entries)) return null;

  const entries: BundleEntry[] = [];
  let skipped = 0;
  for (const item of b.entries as unknown[]) {
    const e = (item ?? {}) as Partial<BundleEntry>;
    const fresh = isNum(e.clientTimestamp) && e.clientTimestamp <= now + CLOCK_SLACK_MS && e.clientTimestamp >= now - MAX_AGE_MS;
    const valid =
      isId(e.id) && isId(e.recordId) && fresh && typeof e.deviceId === "string" && e.deviceId.length <= 100 &&
      e.payload !== null && typeof e.payload === "object";
    const base = valid ? { recordId: e.recordId!, clientTimestamp: e.clientTimestamp!, deviceId: e.deviceId! } : null;
    const payload =
      base && e.kind === "report"
        ? cleanReport(e.payload!, base, known)
        : base && e.kind === "routeCheck"
          ? cleanRouteCheck(e.payload!, base, known)
          : null;
    if (!payload || !base) {
      skipped++;
      continue;
    }
    entries.push({ id: e.id!, kind: e.kind as CarriedKind, ...base, payload });
  }
  return { entries, skipped };
}
