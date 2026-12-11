/**
 * The assistant's 4 tools (SPEC.md › AI ASSISTANT). Each returns the items it
 * found and the oldest "last checked" time behind them. An empty item list
 * means "no data": the answer step then refuses instead of guessing.
 */
import { kmBetween } from "../../../src/lib/geo";
import { rankRoutes } from "../../../src/lib/routes";
import { deriveRoadStatus, type DerivedStatus } from "../../../src/lib/status";
import type { Facility, Road, ServiceType, Village } from "../../../src/lib/types";
import type { Dataset } from "./dataset";
import { findOsmPlaces, osrmRoute, type Fetch, type PlaceCategory } from "./external";

export interface ToolResult {
  items: Record<string, unknown>[];
  /** Oldest check time among the items; null when nothing behind them was ever checked */
  checkedAt: number | null;
}

export interface ToolContext {
  data: Dataset;
  villageId: string;
  now: number;
  fetch: Fetch;
}

type Args = Record<string, unknown>;

const EMPTY: ToolResult = { items: [], checkedAt: null };
const NEARBY_KM = 15;
const CATEGORIES: PlaceCategory[] = ["clinic", "hospital", "pharmacy", "school", "transport"];
const SERVICE_OF: Record<PlaceCategory, ServiceType> = {
  clinic: "clinic",
  hospital: "clinic",
  pharmacy: "pharmacy",
  school: "school",
  transport: "transport",
};

const norm = (s: string) => s.toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);

/** Loose name match both ways: "shel" finds "Ambewadi–Shel road" and "road to Shel" finds "Shel". */
export function matches(query: string, ...names: string[]) {
  const q = norm(query);
  if (!q) return false;
  return names.some((n) => {
    const name = norm(n);
    return name && (name.includes(q) || q.split(" ").some((w) => w.length >= 3 && name.split(" ").includes(w)));
  });
}

function oldest(times: (number | null | undefined)[]): number | null {
  const known = times.filter((t): t is number => typeof t === "number" && t > 0);
  return known.length ? Math.min(...known) : null;
}

function pickVillage(ctx: ToolContext, name?: string): Village | undefined {
  const { villages } = ctx.data;
  return (name && villages.find((v) => matches(name, v.name, v.id))) || villages.find((v) => v.id === ctx.villageId);
}

function statuses(ctx: ToolContext) {
  const map = new Map<string, DerivedStatus>();
  for (const road of ctx.data.roads) map.set(road.id, deriveRoadStatus(road, ctx.data.reports, ctx.now));
  return map;
}

function servingRoads(ctx: ToolContext, facility: Facility): Road[] {
  return ctx.data.roads.filter((r) => r.serviceIds.includes(facility.id));
}

/** reachable if any road to it is open, cut_off if every road is blocked, otherwise not_sure. */
function facilityAccess(roads: Road[], map: Map<string, DerivedStatus>) {
  const found = roads.map((r) => map.get(r.id)).filter((d): d is DerivedStatus => !!d);
  const access = found.some((d) => d.status === "open")
    ? "reachable"
    : found.length && found.every((d) => d.status === "blocked")
      ? "cut_off"
      : "not_sure";
  return { access, checkedAt: oldest(found.map((d) => d.lastCheckedAt)) };
}

export function getRoadStatus(ctx: ToolContext, args: Args): ToolResult {
  const road = str(args.road);
  const village = pickVillage(ctx, str(args.village));
  const roads = road
    ? ctx.data.roads.filter((r) => matches(road, r.name, r.shortCode, r.from, r.to))
    : ctx.data.roads.filter((r) => r.villageId === village?.id);
  if (!roads.length) return EMPTY;
  const map = statuses(ctx);
  const items = roads.map((r) => {
    const d = map.get(r.id)!;
    const cut = ctx.data.facilities.filter((f) => r.serviceIds.includes(f.id)).map((f) => f.name);
    return {
      road: r.name,
      from: r.from,
      to: r.to,
      status: d.status,
      checkedByVolunteer: d.verified,
      lastCheckedAt: d.lastCheckedAt,
      servicesOnThisRoad: cut,
    };
  });
  return { items, checkedAt: oldest(items.map((i) => i.lastCheckedAt)) };
}

export function getServiceStatus(ctx: ToolContext, args: Args): ToolResult {
  const service = CATEGORIES.includes(args.service as PlaceCategory) ? SERVICE_OF[args.service as PlaceCategory] : undefined;
  const village = pickVillage(ctx, str(args.village));
  const facilities = ctx.data.facilities.filter(
    (f) => f.villageId === village?.id && (!service || f.type === service),
  );
  if (!facilities.length) return EMPTY;
  const map = statuses(ctx);
  const items = facilities.map((f) => {
    const roads = servingRoads(ctx, f);
    const { access, checkedAt } = facilityAccess(roads, map);
    return { name: f.name, type: f.type, phone: f.phone ?? null, access, roads: roads.map((r) => r.name), lastCheckedAt: checkedAt };
  });
  return { items, checkedAt: oldest(items.map((i) => i.lastCheckedAt)) };
}

export async function findAlternateRoute(ctx: ToolContext, args: Args): Promise<ToolResult> {
  const to = str(args.to);
  const from = pickVillage(ctx, str(args.from_village));
  const candidates = ctx.data.routes.filter(
    (r) => r.fromVillageId === from?.id && (!to || matches(to, r.toPlace, ...r.villagesPassed)),
  );
  if (!candidates.length) return EMPTY;
  const roadNames = new Map(ctx.data.roads.map((r) => [r.id, r.name]));
  const ranked = rankRoutes(candidates, statuses(ctx));
  const items = await Promise.all(
    ranked.map(async ({ route, km, minutes, safety, lastCheckedAt }) => {
      const road = await osrmRoute(ctx.fetch, route.geometry).catch(() => null);
      return {
        to: route.toPlace,
        via: route.villagesPassed,
        roads: route.roadIds.map((id) => roadNames.get(id) ?? id),
        km: road?.km ?? km,
        minutes: road?.minutes ?? minutes,
        safety,
        lastCheckedAt,
      };
    }),
  );
  return { items, checkedAt: oldest(items.map((i) => i.lastCheckedAt)) };
}

export async function findNearbyPlaces(ctx: ToolContext, args: Args): Promise<ToolResult> {
  const category = CATEGORIES.includes(args.category as PlaceCategory) ? (args.category as PlaceCategory) : "clinic";
  const village = pickVillage(ctx, str(args.village));
  if (!village) return EMPTY;
  const map = statuses(ctx);
  const ours = ctx.data.facilities
    .filter((f) => f.type === SERVICE_OF[category] && kmBetween(village.center, f.location) <= NEARBY_KM)
    .map((f) => {
      const { access, checkedAt } = facilityAccess(servingRoads(ctx, f), map);
      return { name: f.name, km: kmBetween(village.center, f.location), phone: f.phone ?? null, access, source: "saarthilink", lastCheckedAt: checkedAt };
    });
  const osm = await findOsmPlaces(ctx.fetch, category, village.center).catch(() => []);
  const known = new Set(ours.map((p) => norm(p.name)));
  const fromMap = osm
    .filter((p) => !known.has(norm(p.name)))
    .map((p) => ({ name: p.name, km: kmBetween(village.center, p.location), phone: null, access: "not_sure", source: "openstreetmap", lastCheckedAt: ctx.now }));
  const items = [...ours, ...fromMap]
    .sort((a, b) => a.km - b.km)
    .slice(0, 5)
    .map((p) => ({ ...p, km: Math.round(p.km * 10) / 10 }));
  return { items, checkedAt: oldest(items.map((i) => i.lastCheckedAt)) };
}

export const TOOLS = {
  find_nearby_places: findNearbyPlaces,
  get_road_status: getRoadStatus,
  find_alternate_route: findAlternateRoute,
  get_service_status: getServiceStatus,
} as const;

export type ToolName = keyof typeof TOOLS;

export async function runTool(ctx: ToolContext, name: string, args: Args): Promise<ToolResult> {
  const tool = TOOLS[name as ToolName];
  if (!tool) return EMPTY;
  try {
    return await tool(ctx, args ?? {});
  } catch {
    return EMPTY;
  }
}
