/**
 * Offline map tiles. "Save village map" fetches the OpenStreetMap tiles that
 * cover the village into the same cache the service worker reads from, so the
 * map works with no signal. Kept small (a few hundred tiles) to respect the
 * OSM tile usage policy; production should use its own tile server.
 */
import type { LatLng } from "./types";

export const TILE_CACHE = "sl-map-tiles";
export const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
export const ZOOMS = [12, 13, 14, 15, 16];

export function lngToTileX(lng: number, z: number) {
  return Math.floor(((lng + 180) / 360) * 2 ** z);
}
export function latToTileY(lat: number, z: number) {
  const r = (lat * Math.PI) / 180;
  return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z);
}

export function bboxOf(points: LatLng[], padDeg = 0.01): [LatLng, LatLng] {
  const lats = points.map((p) => p[0]);
  const lngs = points.map((p) => p[1]);
  return [
    [Math.min(...lats) - padDeg, Math.min(...lngs) - padDeg],
    [Math.max(...lats) + padDeg, Math.max(...lngs) + padDeg],
  ];
}

export function tileUrls([[south, west], [north, east]]: [LatLng, LatLng], zooms = ZOOMS): string[] {
  const urls: string[] = [];
  for (const z of zooms) {
    for (let x = lngToTileX(west, z); x <= lngToTileX(east, z); x++) {
      for (let y = latToTileY(north, z); y <= latToTileY(south, z); y++) {
        urls.push(TILE_URL.replace("{z}", String(z)).replace("{x}", String(x)).replace("{y}", String(y)));
      }
    }
  }
  return urls;
}

const SAVED_KEY = "sl-map-saved";

export function isMapSaved(villageId: string) {
  try {
    return (JSON.parse(localStorage.getItem(SAVED_KEY) ?? "[]") as string[]).includes(villageId);
  } catch {
    return false;
  }
}

/** Download tiles in small batches. Resolves with the number saved. */
export async function saveVillageTiles(villageId: string, urls: string[], onProgress: (pct: number) => void) {
  const cache = await caches.open(TILE_CACHE);
  let done = 0;
  for (let i = 0; i < urls.length; i += 6) {
    await Promise.all(
      urls.slice(i, i + 6).map(async (url) => {
        if (!(await cache.match(url))) {
          const res = await fetch(url, { mode: "cors" });
          if (res.ok) await cache.put(url, res);
        }
        done++;
      }),
    );
    onProgress(Math.round((done / urls.length) * 100));
  }
  const saved = new Set<string>(JSON.parse(localStorage.getItem(SAVED_KEY) ?? "[]"));
  saved.add(villageId);
  localStorage.setItem(SAVED_KEY, JSON.stringify([...saved]));
  return done;
}
