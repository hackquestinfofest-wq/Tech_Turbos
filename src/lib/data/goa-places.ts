import { kmBetween as haversineKm } from "../geo";
import type { Facility, LatLng, Village } from "../types";
import type { Snapshot } from "./seed";

/**
 * Every Goa village, clinic and school from the offline map pack
 * (public/packs/goa/places.json, OpenStreetMap). Added to the sample data so the
 * app works anywhere in Goa: the device's GPS picks the nearest village.
 */
export const GOA_PREFIX = "goa-";

interface RawPlaces {
  safe: ["clinic" | "shelter" | "relay", string, number, number][];
  villages: [string, number, number][];
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function goaPlaces(raw: RawPlaces): { villages: Village[]; facilities: Facility[] } {
  const villages: Village[] = raw.villages.map(([name, lat, lon], i) => ({
    id: `${GOA_PREFIX}${i}-${slug(name)}`,
    name,
    center: [lat, lon],
    boundary: [],
    contacts: [],
  }));
  const facilities: Facility[] = raw.safe
    .filter(([kind]) => kind !== "relay")
    .map(([kind, name, lat, lon], i) => ({
      id: `${GOA_PREFIX}f${i}`,
      villageId: nearestVillage(villages, [lat, lon])?.id ?? "",
      type: kind === "clinic" ? "clinic" : "school",
      name,
      location: [lat, lon] as LatLng,
      approved: true,
    }));
  return { villages, facilities };
}

export function nearestVillage(villages: Village[], at: LatLng): Village | null {
  let best: Village | null = null;
  let bestKm = Infinity;
  for (const v of villages) {
    const km = haversineKm(at, v.center);
    if (km < bestKm) {
      bestKm = km;
      best = v;
    }
  }
  return best;
}

/** Replaces any earlier Goa places in the snapshot with these. */
export function withGoaPlaces(s: Snapshot, goa: { villages: Village[]; facilities: Facility[] }): Snapshot {
  const mine = (id: string) => id.startsWith(GOA_PREFIX);
  return {
    ...s,
    villages: [...s.villages.filter((v) => !mine(v.id)), ...goa.villages],
    facilities: [...s.facilities.filter((f) => !mine(f.id)), ...goa.facilities],
  };
}

export async function fetchGoaPlaces(): Promise<{ villages: Village[]; facilities: Facility[] } | null> {
  try {
    const res = await fetch("/packs/goa/places.json");
    return res.ok ? goaPlaces(await res.json()) : null;
  } catch {
    return null;
  }
}
