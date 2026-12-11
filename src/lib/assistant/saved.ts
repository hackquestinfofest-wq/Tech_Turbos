/**
 * What the assistant can still offer with no signal (SPEC.md › AI ASSISTANT):
 * answers it gave before, saved on the phone, and the nearest saved places.
 */
import { kmBetween } from "../geo";
import { kvGet, kvSet } from "../offline/db";
import type { DerivedStatus } from "../status";
import type { Facility, Road, Village } from "../types";
import type { AssistantReply } from "./types";

export interface SavedAnswer {
  question: string;
  reply: Extract<AssistantReply, { kind: "answer" }>;
  savedAt: number;
}

const KEY = "assistant-answers";
const MAX_SAVED = 30;

export function questionKey(villageId: string, question: string) {
  return `${villageId}|${question.toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{N}]+/gu, " ").trim()}`;
}

async function all(): Promise<Record<string, SavedAnswer>> {
  return (await kvGet<Record<string, SavedAnswer>>(KEY)) ?? {};
}

export async function saveAnswer(villageId: string, question: string, reply: SavedAnswer["reply"], now = Date.now()) {
  const saved = await all();
  saved[questionKey(villageId, question)] = { question, reply, savedAt: now };
  const newest = Object.entries(saved)
    .sort(([, a], [, b]) => b.savedAt - a.savedAt)
    .slice(0, MAX_SAVED);
  await kvSet(KEY, Object.fromEntries(newest));
}

export async function findSavedAnswer(villageId: string, question: string): Promise<SavedAnswer | undefined> {
  return (await all())[questionKey(villageId, question)];
}

export interface NearbyPlace {
  facility: Facility;
  km: number;
  /** open if any road to it is open, blocked if all are, otherwise unverified */
  access: "open" | "blocked" | "unverified";
}

/** Up to 3 approved places nearest to the village centre, with whether a road there is open. */
export function nearestSavedPlaces(
  village: Village | undefined,
  facilities: Facility[],
  roads: Road[],
  statuses: Map<string, DerivedStatus>,
): NearbyPlace[] {
  if (!village) return [];
  return facilities
    .filter((f) => f.approved)
    .map((facility) => {
      const found = roads.filter((r) => r.serviceIds.includes(facility.id)).map((r) => statuses.get(r.id)?.status);
      const access: NearbyPlace["access"] = found.includes("open")
        ? "open"
        : found.length && found.every((s) => s === "blocked")
          ? "blocked"
          : "unverified";
      return { facility, km: Math.round(kmBetween(village.center, facility.location) * 10) / 10, access };
    })
    .sort((a, b) => a.km - b.km)
    .slice(0, 3);
}
