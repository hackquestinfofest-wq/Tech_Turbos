import { describe, expect, it } from "vitest";
import { createSeed } from "./data/seed";
import { rankRoutes } from "./routes";
import { deriveRoadStatus } from "./status";

describe("rankRoutes", () => {
  const now = Date.now();
  const seed = createSeed(now);
  const statuses = new Map(seed.roads.map((r) => [r.id, deriveRoadStatus(r, seed.reports, now)]));

  it("puts the checked route first and flags blocked ones", () => {
    const ranked = rankRoutes(seed.routes, statuses);
    expect(ranked[0].route.id).toBe("alt-kasarde");
    expect(ranked[0].safety).toBe("checked");
    expect(ranked.find((r) => r.route.id === "alt-ambewadi")?.safety).toBe("blocked");
  });

  it("never counts a road as checked from resident reports alone", () => {
    const open = new Map([...statuses].map(([id, d]) => [id, { ...d, status: "open" as const, verified: false }]));
    expect(rankRoutes(seed.routes, open).every((r) => r.safety === "notChecked")).toBe(true);
  });

  it("returns at most 3 routes with distance and time", () => {
    const many = [...seed.routes, ...seed.routes].map((r, i) => ({ ...r, id: `${r.id}-${i}` }));
    const ranked = rankRoutes(many, statuses);
    expect(ranked).toHaveLength(3);
    expect(ranked[0].km).toBeGreaterThan(0);
    expect(ranked[0].minutes).toBeGreaterThan(0);
  });
});
