/** Distances with Turf. Coordinates in the app are [lat, lng]; Turf wants [lng, lat]. */
import distance from "@turf/distance";
import length from "@turf/length";
import { lineString, point } from "@turf/helpers";
import type { LatLng } from "./types";

const toTurf = ([lat, lng]: LatLng): [number, number] => [lng, lat];

export function kmBetween(a: LatLng, b: LatLng): number {
  return distance(point(toTurf(a)), point(toTurf(b)), { units: "kilometers" });
}

export function lineKm(coords: LatLng[]): number {
  if (coords.length < 2) return 0;
  return length(lineString(coords.map(toTurf)), { units: "kilometers" });
}

/** Distance from a point to the nearest vertex of a road (good enough for village roads). */
export function kmToRoad(from: LatLng, geometry: LatLng[]): number {
  return Math.min(...geometry.map((p) => kmBetween(from, p)));
}
