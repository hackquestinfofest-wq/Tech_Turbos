/**
 * Open map services, both free and keyless:
 *  - Overpass (OpenStreetMap) for places near a village
 *  - OSRM for road distance and driving time along an alternate route
 * Each call has a short timeout; on any failure the tools fall back to the
 * app's own data, so a slow map server never blocks an answer.
 */
import type { LatLng } from "../../../src/lib/types";

export type Fetch = typeof fetch;

export const OVERPASS_URL = process.env.OVERPASS_URL || "https://overpass-api.de/api/interpreter";
export const OSRM_URL = process.env.OSRM_URL || "https://router.project-osrm.org";
const TIMEOUT_MS = 8000;

export type PlaceCategory = "clinic" | "hospital" | "pharmacy" | "school" | "transport";

const OSM_FILTERS: Record<PlaceCategory, string[]> = {
  clinic: ['nwr["amenity"~"^(clinic|doctors|hospital)$"]', 'nwr["healthcare"~"^(centre|clinic|doctor)$"]'],
  hospital: ['nwr["amenity"="hospital"]'],
  pharmacy: ['nwr["amenity"="pharmacy"]'],
  school: ['nwr["amenity"="school"]'],
  transport: ['nwr["highway"="bus_stop"]', 'nwr["amenity"="bus_station"]'],
};

export interface OsmPlace {
  name: string;
  location: LatLng;
}

export function overpassQuery(category: PlaceCategory, [lat, lng]: LatLng, radiusM: number) {
  const parts = OSM_FILTERS[category].map((f) => `${f}(around:${radiusM},${lat},${lng});`).join("");
  return `[out:json][timeout:8];(${parts});out center 20;`;
}

interface OverpassElement {
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

export function parseOverpass(json: unknown): OsmPlace[] {
  const elements = (json as { elements?: OverpassElement[] })?.elements ?? [];
  const places: OsmPlace[] = [];
  for (const e of elements) {
    const lat = e.lat ?? e.center?.lat;
    const lon = e.lon ?? e.center?.lon;
    const name = e.tags?.name;
    if (typeof lat === "number" && typeof lon === "number" && name) places.push({ name, location: [lat, lon] });
  }
  return places;
}

async function getJson(fetchFn: Fetch, url: string, init?: RequestInit): Promise<unknown> {
  const response = await fetchFn(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

export async function findOsmPlaces(fetchFn: Fetch, category: PlaceCategory, center: LatLng, radiusM = 10_000) {
  const body = new URLSearchParams({ data: overpassQuery(category, center, radiusM) });
  return parseOverpass(await getJson(fetchFn, OVERPASS_URL, { method: "POST", body }));
}

/** Up to 10 evenly spaced points, so OSRM follows the alternate road and not its own shortcut. */
export function samplePoints(geometry: LatLng[], max = 10): LatLng[] {
  if (geometry.length <= max) return geometry;
  const step = (geometry.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => geometry[Math.round(i * step)]);
}

export async function osrmRoute(fetchFn: Fetch, geometry: LatLng[]) {
  const coords = samplePoints(geometry).map(([lat, lng]) => `${lng},${lat}`).join(";");
  const json = (await getJson(fetchFn, `${OSRM_URL}/route/v1/driving/${coords}?overview=false`)) as {
    code?: string;
    routes?: { distance: number; duration: number }[];
  };
  const route = json.code === "Ok" ? json.routes?.[0] : undefined;
  if (!route) return null;
  return { km: Math.round(route.distance / 100) / 10, minutes: Math.max(1, Math.round(route.duration / 60)) };
}
