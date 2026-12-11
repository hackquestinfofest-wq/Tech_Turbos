/**
 * Answers to the fixed Ask questions, from data on the phone only
 * (SPEC.md › SCREENS (RESIDENT) 5). No connection, no AI. A place counts as
 * reachable only by a road that a trained responder checked open
 * (SPEC.md › SAFETY RULES 3).
 */
import { kmBetween } from "../geo";
import type { DerivedStatus } from "../status";
import type { Facility, Road, ServiceType, Village } from "../types";

export type LocalQuestion = "clinic" | "school" | "roads" | "emergency";
export const LOCAL_QUESTIONS: LocalQuestion[] = ["clinic", "school", "roads", "emergency"];

export type Access = "reachable" | "cutOff" | "notChecked";

export interface PlaceAnswer {
  facility: Facility;
  km: number;
  access: Access;
  /** The road that decides the answer: a checked-open one, else a blocked one */
  road: Road | null;
  checkedAt: number | null;
}

export interface RoadsAnswer {
  open: { road: Road; checkedAt: number | null }[];
  others: number;
}

const TYPES: Record<"clinic" | "school", ServiceType[]> = { clinic: ["clinic", "pharmacy"], school: ["school"] };

const checkedOpen = (d?: DerivedStatus) => d?.status === "open" && d.verified;

/** Up to 3 nearest places of that kind, with whether a checked road reaches them. */
export function placeAnswers(
  kind: "clinic" | "school",
  village: Village | undefined,
  facilities: Facility[],
  roads: Road[],
  statuses: Map<string, DerivedStatus>,
): PlaceAnswer[] {
  if (!village) return [];
  return facilities
    .filter((f) => f.approved && TYPES[kind].includes(f.type))
    .map((facility) => {
      const linked = roads.filter((r) => r.serviceIds.includes(facility.id));
      const open = linked.find((r) => checkedOpen(statuses.get(r.id)));
      const blocked = linked.length > 0 && linked.every((r) => statuses.get(r.id)?.status === "blocked");
      const road = open ?? (blocked ? linked[0] : null);
      const access: Access = open ? "reachable" : blocked ? "cutOff" : "notChecked";
      return {
        facility,
        km: Math.round(kmBetween(village.center, facility.location) * 10) / 10,
        access,
        road,
        checkedAt: road ? (statuses.get(road.id)?.lastCheckedAt ?? null) : null,
      };
    })
    .sort((a, b) => a.km - b.km)
    .slice(0, 3);
}

/** Roads of the village that a responder checked open, newest check first. */
export function roadsAnswer(villageId: string, roads: Road[], statuses: Map<string, DerivedStatus>): RoadsAnswer {
  const mine = roads.filter((r) => r.villageId === villageId);
  const open = mine
    .filter((r) => checkedOpen(statuses.get(r.id)))
    .map((road) => ({ road, checkedAt: road.verifiedAt }))
    .sort((a, b) => (b.checkedAt ?? 0) - (a.checkedAt ?? 0));
  return { open, others: mine.length - open.length };
}
