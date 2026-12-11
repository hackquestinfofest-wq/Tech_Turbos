import { describe, expect, it } from "vitest";
import { averageMinutesToVerify, dashboardCounts, mostBlockedRoads, parseBoundary, parsePoint, reportsCsv, resolvedPerVillage, roadQueue, servicesCutBy } from "./admin";
import { normalisePhone } from "./data/admin-actions";
import { createSeed } from "./data/seed";
import { deriveRoadStatus } from "./status";

const NOW = 1_800_000_000_000;
const seed = () => createSeed(NOW);
const statusesOf = (s: ReturnType<typeof seed>) => new Map(s.roads.map((r) => [r.id, deriveRoadStatus(r, s.reports, NOW)]));

describe("roadQueue", () => {
  it("puts roads that need a check first, with trust and conflict flags", () => {
    const s = seed();
    const queue = roadQueue(s, statusesOf(s), "all", NOW);
    expect(queue.length).toBeGreaterThan(0);
    expect(queue[0].priority).toBeGreaterThanOrEqual(queue[queue.length - 1].priority);
    const conflict = queue.find((q) => q.road.id === "r-ambe-shel")!;
    expect(conflict.conflict).toBe(true);
    expect(conflict.trust).toBeGreaterThan(0);
  });

  it("finds duplicate reports that say the same thing", () => {
    const s = seed();
    const bridge = roadQueue(s, statusesOf(s), "all", NOW).find((q) => q.road.id === "r-bridge")!;
    expect(bridge.reports.length).toBe(2);
    expect(bridge.duplicates.map((r) => r.id)).toEqual(["rep-1"]); // newest kept, older folded in
  });

  it("only includes the villages in scope", () => {
    const s = seed();
    expect(roadQueue(s, statusesOf(s), ["kasarde"], NOW).every((q) => q.road.villageId === "kasarde")).toBe(true);
  });
});

describe("servicesCutBy", () => {
  it("lists only approved services linked to the road", () => {
    const s = seed();
    const road = s.roads.find((r) => r.id === "r-bridge")!;
    const cut = servicesCutBy(road, s.facilities);
    expect(cut.every((f) => f.approved && road.serviceIds.includes(f.id))).toBe(true);
    expect(servicesCutBy({ serviceIds: [] }, s.facilities)).toEqual([]);
  });
});

describe("dashboardCounts", () => {
  it("counts villages by status, recent reports and volunteers online", () => {
    const s = seed();
    const c = dashboardCounts(s, statusesOf(s), "all", NOW);
    expect(c.villagesOpen + c.villagesBlocked + c.villagesUnverified).toBe(s.villages.length);
    expect(c.reports24h).toBe(s.reports.filter((r) => NOW - r.clientTimestamp <= 86_400_000).length);
    expect(c.volunteersOnline).toBe(1);
  });
});

describe("analytics", () => {
  it("averages minutes from report to the next check", () => {
    const s = seed();
    s.reports = [{ ...s.reports[0], roadId: "r-shel", clientTimestamp: NOW - 3 * 3_600_000 }];
    s.verifications = [{ id: "v", roadId: "r-shel", villageId: "shelwadi", volunteerUid: "x", outcome: "blocked", at: NOW - 2 * 3_600_000, deviceId: "d" }];
    s.audit = [];
    expect(averageMinutesToVerify(s)).toBe(60);
  });

  it("returns null when nothing has been checked yet", () => {
    const s = seed();
    s.verifications = [];
    s.audit = [];
    expect(averageMinutesToVerify(s)).toBeNull();
  });

  it("counts resolved reports per village and ranks blocked roads", () => {
    const s = seed();
    const per = resolvedPerVillage(s);
    expect(per.find((v) => v.villageId === "shelwadi")!.total).toBeGreaterThan(0);
    const ranked = mostBlockedRoads(s);
    expect(ranked[0].count).toBeGreaterThanOrEqual(ranked[ranked.length - 1].count);
  });
});

describe("reportsCsv", () => {
  it("has a header and one row per report, quoted", () => {
    const s = seed();
    const lines = reportsCsv(s).split("\r\n");
    expect(lines[0]).toContain('"report_id"');
    expect(lines).toHaveLength(s.reports.length + 1);
  });

  it("neutralises spreadsheet formulas in notes and names", () => {
    const s = seed();
    s.roads[0].name = "=HYPERLINK(\"x\")";
    s.reports = [{ ...s.reports[0], roadId: s.roads[0].id }];
    expect(reportsCsv(s)).toContain(`"'=HYPERLINK(""x"")"`);
  });
});

describe("village editor parsing", () => {
  it("reads points and boundaries", () => {
    expect(parsePoint("15.99, 73.71")).toEqual([15.99, 73.71]);
    expect(parsePoint("99, 73")).toBeNull();
    expect(parseBoundary("")).toEqual([]);
    expect(parseBoundary("1,2\n3,4\n5 6")).toEqual([[1, 2], [3, 4], [5, 6]]);
    expect(parseBoundary("1,2\n3,4")).toBeNull(); // fewer than 3 points
    expect(parseBoundary("1,2\nabc\n5,6")).toBeNull();
  });
});

describe("normalisePhone", () => {
  it("accepts Indian mobile numbers in common forms", () => {
    expect(normalisePhone("98765 43210")).toBe("+919876543210");
    expect(normalisePhone("+91 98765-43210")).toBe("+919876543210");
    expect(normalisePhone("12345")).toBeNull();
    expect(normalisePhone("0123456789")).toBeNull();
  });
});
