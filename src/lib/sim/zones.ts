import { edgePoints, type Graph, type LatLng } from "./pack";

export type ZoneType = "floodRoad" | "bridge" | "downstream" | "landslide" | "noSignal";

export interface DangerZone {
  id: string;
  type: ZoneType;
  /** Plain place name shown to the user */
  place: string;
  lat: number;
  lon: number;
  radiusM: number;
  source: string;
  date: string;
  /** Reviewing authority, or null: shown as "Not yet reviewed" */
  reviewer: string | null;
}

const SAMPLE = "sample";
const DATE = "2026-12-11";

/**
 * SAMPLE zones for the demo only. Placed on real Goa roads so routing visibly
 * avoids them, but they are NOT real hazard data and have no reviewer.
 */
export const SAMPLE_ZONES: DangerZone[] = [
  { id: "z-valpoi", type: "bridge", place: "Valpoi, SH1", lat: 15.53107, lon: 74.13716, radiusM: 250, source: SAMPLE, date: DATE, reviewer: null },
  { id: "z-ganjem", type: "downstream", place: "Ganjem, MDR28", lat: 15.46642, lon: 74.08915, radiusM: 400, source: SAMPLE, date: DATE, reviewer: null },
  { id: "z-usgao", type: "floodRoad", place: "Usgao, MDR28", lat: 15.4435, lon: 74.06435, radiusM: 300, source: SAMPLE, date: DATE, reviewer: null },
  { id: "z-mapusa", type: "floodRoad", place: "Mapusa, Hutatma Chowk", lat: 15.59092, lon: 73.81019, radiusM: 200, source: SAMPLE, date: DATE, reviewer: null },
  { id: "z-mollem", type: "landslide", place: "Mollem ghat", lat: 15.39359, lon: 74.23836, radiusM: 500, source: SAMPLE, date: DATE, reviewer: null },
  { id: "z-chorla", type: "landslide", place: "Chorla ghat road", lat: 15.6485, lon: 74.11679, radiusM: 500, source: SAMPLE, date: DATE, reviewer: null },
  { id: "z-netravali", type: "noSignal", place: "Netravali", lat: 15.09444, lon: 74.21396, radiusM: 3000, source: SAMPLE, date: DATE, reviewer: null },
];

/** Zones a route must never pass through. "No signal" stretches are shown, not avoided. */
export const blocksRoutes = (z: DangerZone) => z.type !== "noSignal";
export const floods = (z: DangerZone) => z.type === "floodRoad" || z.type === "bridge" || z.type === "downstream";

export function metres(a: LatLng, b: LatLng): number {
  const r = Math.PI / 180;
  const dLa = (b[0] - a[0]) * r;
  const dLo = (b[1] - a[1]) * r;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

export const inZone = (p: LatLng, z: DangerZone, extraM = 0) => metres(p, [z.lat, z.lon]) <= z.radiusM + extraM;

/** 1 for every edge with any point inside a zone that blocks routes. */
export function blockedEdges(g: Graph, zones: DangerZone[]): Uint8Array {
  const out = new Uint8Array(g.ea.length);
  const active = zones.filter(blocksRoutes);
  if (!active.length) return out;
  // Cheap box test first: about 1 degree = 111 km.
  const boxes = active.map((z) => ({ z, d: (z.radiusM + 2000) / 111000 }));
  for (let e = 0; e < out.length; e++) {
    const la = g.lat[g.ea[e]];
    const lo = g.lon[g.ea[e]];
    const near = boxes.filter(({ z, d }) => Math.abs(la - z.lat) < d + 0.05 && Math.abs(lo - z.lon) < d + 0.05);
    if (!near.length) continue;
    const pts = edgePoints(g, e);
    if (near.some(({ z }) => pts.some((p) => inZone(p, z)))) out[e] = 1;
  }
  return out;
}

/** Zones sorted by distance from the user. */
export function zonesNear(p: LatLng, zones: DangerZone[]): { zone: DangerZone; metres: number }[] {
  return zones
    .map((zone) => ({ zone, metres: Math.max(0, metres(p, [zone.lat, zone.lon]) - zone.radiusM) }))
    .sort((a, b) => a.metres - b.metres);
}

/** The zone the user is inside or within `warnM` of, nearest first. */
export function approaching(p: LatLng, zones: DangerZone[], warnM = 500) {
  return zonesNear(p, zones).find((z) => z.metres <= warnM) ?? null;
}
