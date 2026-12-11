// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { createSeed } from "../../../src/lib/data/seed";
import type { Dataset } from "./dataset";
import { overpassQuery, parseOverpass, samplePoints } from "./external";
import { findAlternateRoute, findNearbyPlaces, getRoadStatus, getServiceStatus, matches, runTool, type ToolContext } from "./tools";

const NOW = Date.UTC(2026, 11, 11, 12);

function ctx(over: Partial<ToolContext> = {}, data?: Partial<Dataset>): ToolContext {
  const s = createSeed(NOW);
  return {
    data: { villages: s.villages, roads: s.roads, reports: s.reports, facilities: s.facilities.filter((f) => f.approved), routes: s.routes, ...data },
    villageId: "shelwadi",
    now: NOW,
    fetch: vi.fn(async () => {
      throw new Error("offline");
    }) as unknown as typeof fetch,
    ...over,
  };
}

describe("matches", () => {
  it("finds roads by part of a name, both ways", () => {
    expect(matches("shel", "Ambewadi–Shel road")).toBe(true);
    expect(matches("another road to Shel", "Shel")).toBe(true);
    expect(matches("river bridge", "River bridge road")).toBe(true);
    expect(matches("moon", "River bridge road", "BRIDGE")).toBe(false);
    expect(matches("  ", "anything")).toBe(false);
  });
});

describe("get_road_status", () => {
  it("returns the matching road with its derived status and check time", () => {
    const r = getRoadStatus(ctx(), { road: "river bridge" });
    expect(r.items).toHaveLength(1);
    expect(r.items[0]).toMatchObject({ road: "River bridge road" });
    expect(["open", "blocked", "unverified", "conflicting"]).toContain(r.items[0].status);
    expect(r.checkedAt).toBe(r.items[0].lastCheckedAt);
  });

  it("lists the person's village roads when no road is named", () => {
    const r = getRoadStatus(ctx(), {});
    expect(r.items.length).toBeGreaterThan(1);
  });

  it("returns no items for an unknown road", () => {
    expect(getRoadStatus(ctx(), { road: "Moon highway" })).toEqual({ items: [], checkedAt: null });
  });
});

describe("get_service_status", () => {
  it("reports whether the village clinic can be reached", () => {
    const r = getServiceStatus(ctx(), { service: "clinic" });
    expect(r.items[0]).toMatchObject({ name: "Shel Primary Health Centre", type: "clinic" });
    expect(["reachable", "cut_off", "not_sure"]).toContain(r.items[0].access);
  });

  it("returns nothing when the village has no such service", () => {
    expect(getServiceStatus(ctx(), { service: "transport", village: "Kasarde" }).items).toEqual([]);
  });
});

describe("find_alternate_route", () => {
  it("ranks routes to a place and falls back to straight-line facts when OSRM fails", async () => {
    const r = await findAlternateRoute(ctx(), { to: "Shel" });
    expect(r.items.length).toBeGreaterThan(0);
    expect(r.items[0]).toHaveProperty("km");
    expect(r.items[0]).toHaveProperty("safety");
  });

  it("uses OSRM distance and time when it answers", async () => {
    const fetchFn = vi.fn(async () => Response.json({ code: "Ok", routes: [{ distance: 12_340, duration: 1_500 }] }));
    const r = await findAlternateRoute(ctx({ fetch: fetchFn as unknown as typeof fetch }), { to: "Shel" });
    expect(r.items[0]).toMatchObject({ km: 12.3, minutes: 25 });
  });

  it("finds nothing for a place with no known routes", async () => {
    expect((await findAlternateRoute(ctx(), { to: "Mumbai" })).items).toEqual([]);
  });
});

describe("find_nearby_places", () => {
  it("merges OpenStreetMap places with the village list, nearest first", async () => {
    const fetchFn = vi.fn(async () =>
      Response.json({ elements: [{ lat: 16.0, lon: 73.72, tags: { name: "Kasarde Sub-centre" } }, { lat: 16, lon: 73, tags: {} }] }),
    );
    const r = await findNearbyPlaces(ctx({ fetch: fetchFn as unknown as typeof fetch }), { category: "clinic" });
    const names = r.items.map((i) => i.name);
    expect(names).toContain("Shel Primary Health Centre");
    expect(names).toContain("Kasarde Sub-centre");
    const kms = r.items.map((i) => i.km as number);
    expect(kms).toEqual([...kms].sort((a, b) => a - b));
  });

  it("still answers from the village list when OpenStreetMap is down", async () => {
    const r = await findNearbyPlaces(ctx(), { category: "pharmacy" });
    expect(r.items.map((i) => i.name)).toContain("Kasarde Medical Store");
  });
});

describe("runTool", () => {
  it("treats unknown tools and tool errors as no data", async () => {
    expect(await runTool(ctx(), "delete_everything", {})).toEqual({ items: [], checkedAt: null });
    const broken = ctx({}, { roads: null as never });
    expect(await runTool(broken, "get_road_status", {})).toEqual({ items: [], checkedAt: null });
  });
});

describe("open map helpers", () => {
  it("builds an Overpass query around the village", () => {
    expect(overpassQuery("school", [16, 73.7], 5000)).toContain('nwr["amenity"="school"](around:5000,16,73.7);');
  });
  it("skips unnamed places", () => {
    expect(parseOverpass({ elements: [{ center: { lat: 1, lon: 2 }, tags: { name: "A" } }, { lat: 1, lon: 2 }] })).toEqual([
      { name: "A", location: [1, 2] },
    ]);
    expect(parseOverpass(null)).toEqual([]);
  });
  it("samples long roads down to 10 points, keeping both ends", () => {
    const line = Array.from({ length: 50 }, (_, i) => [i, i] as [number, number]);
    const s = samplePoints(line);
    expect(s).toHaveLength(10);
    expect(s[0]).toEqual([0, 0]);
    expect(s[9]).toEqual([49, 49]);
  });
});
