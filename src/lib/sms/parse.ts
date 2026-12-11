/**
 * SMS reports from basic phones (SPEC.md › OFFLINE AND SYNC, layer 4):
 *   BLOCK <ROAD>   e.g. "BLOCK SHEL"
 *   OPEN <ROAD>    e.g. "open river bridge"
 * Case, extra spaces and simple punctuation are ignored. <ROAD> is the road's
 * SMS code (set by the panchayat in Roads and services) or the start of its name.
 * Shared by the app's unit tests and the SMS webhook Cloud Function.
 */
import type { ReportedStatus, Road } from "../types";

export type SmsParse =
  | { ok: true; status: ReportedStatus; road: string }
  | { ok: false; reason: "unknownCommand" | "noRoad" };

const WORDS: Record<string, ReportedStatus> = {
  BLOCK: "blocked",
  BLOCKED: "blocked",
  OPEN: "open",
  OPENED: "open",
};

/** Upper case, letters and digits only, single spaces. */
export function normaliseSms(text: string) {
  return text
    .normalize("NFKC")
    .toUpperCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function parseSms(text: string): SmsParse {
  const [word, ...rest] = normaliseSms(text).split(" ");
  const status = WORDS[word ?? ""];
  if (!status) return { ok: false, reason: "unknownCommand" };
  const road = rest.join(" ");
  return road ? { ok: true, status, road } : { ok: false, reason: "noRoad" };
}

export type RoadMatch = { ok: true; road: Road } | { ok: false; reason: "unknownRoad" | "ambiguous"; codes: string[] };

const squash = (s: string) => normaliseSms(s).replace(/ /g, "");

/** Exact SMS code first, then a unique road whose name or code starts with what was sent. */
export function matchRoad(sent: string, roads: Road[]): RoadMatch {
  const key = squash(sent);
  const exact = roads.filter((r) => squash(r.shortCode) === key);
  if (exact.length === 1) return { ok: true, road: exact[0] };
  const starts = key
    ? roads.filter((r) => squash(r.shortCode).startsWith(key) || squash(r.name).startsWith(key))
    : [];
  if (starts.length === 1) return { ok: true, road: starts[0] };
  const pool = exact.length > 1 ? exact : starts.length > 1 ? starts : roads;
  return { ok: false, reason: starts.length > 1 || exact.length > 1 ? "ambiguous" : "unknownRoad", codes: pool.map((r) => r.shortCode).slice(0, 6) };
}
