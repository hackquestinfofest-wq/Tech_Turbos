import { describe, expect, it } from "vitest";
import { deriveRoadStatus, reportWeight, verificationPriority } from "./status";
import type { Report, Road } from "./types";

const NOW = 1_800_000_000_000;
const H = 3_600_000;

const road = (p: Partial<Road> = {}): Road => ({
  id: "r1", villageId: "v1", name: "Test road", shortCode: "TEST", from: "A", to: "B",
  geometry: [], verifiedStatus: "open", verifiedAt: NOW - 2 * H, verifiedBy: "vol", serviceIds: [], ...p,
});
const report = (p: Partial<Report>): Report => ({
  id: Math.random().toString(36), roadId: "r1", villageId: "v1", status: "blocked",
  clientTimestamp: NOW - 10 * 60_000, deviceId: "d", syncStatus: "synced", source: "app",
  reporterRole: "resident_gps", ...p,
});

describe("reportWeight", () => {
  it("halves every 3 hours", () => {
    expect(reportWeight(report({ reporterRole: "volunteer", clientTimestamp: NOW }), NOW)).toBe(3);
    expect(reportWeight(report({ reporterRole: "volunteer", clientTimestamp: NOW - 3 * H }), NOW)).toBeCloseTo(1.5);
    expect(reportWeight(report({ reporterRole: "unverified", clientTimestamp: NOW }), NOW)).toBe(1);
  });
});

describe("deriveRoadStatus", () => {
  it("uses the verified status when there are no newer reports", () => {
    const d = deriveRoadStatus(road(), [], NOW);
    expect(d.status).toBe("open");
    expect(d.verified).toBe(true);
  });

  it("is unverified when nobody has checked it", () => {
    expect(deriveRoadStatus(road({ verifiedStatus: null, verifiedAt: null }), [], NOW).status).toBe("unverified");
  });

  it("never lets a late report overwrite a newer verified status", () => {
    const late = report({ status: "blocked", reporterRole: "volunteer", clientTimestamp: NOW - 5 * H });
    const d = deriveRoadStatus(road(), [late], NOW);
    expect(d.status).toBe("open");
    expect(d.lateReports).toHaveLength(1);
  });

  it("shows unverified for a single low-trust contradicting report", () => {
    const d = deriveRoadStatus(road(), [report({ reporterRole: "unverified" })], NOW);
    expect(d.status).toBe("unverified");
  });

  it("shows blocked once trusted evidence passes the threshold", () => {
    const d = deriveRoadStatus(road(), [report({}), report({ reporterRole: "unverified" })], NOW);
    expect(d.status).toBe("blocked");
    expect(d.verified).toBe(false);
  });

  it("marks opposing reports of similar weight as conflicting and keeps both", () => {
    const d = deriveRoadStatus(road(), [report({ status: "blocked" }), report({ status: "open" })], NOW);
    expect(d.status).toBe("conflicting");
    expect(d.activeReports).toHaveLength(2);
  });

  it("treats a fresh volunteer report as a verification", () => {
    const d = deriveRoadStatus(road(), [report({ reporterRole: "volunteer" })], NOW);
    expect(d.status).toBe("blocked");
    expect(d.verified).toBe(true);
  });

  it("never lets resident reports open a road", () => {
    const opens = [report({ status: "open" }), report({ status: "open" }), report({ status: "open" })];
    expect(deriveRoadStatus(road({ verifiedStatus: null, verifiedAt: null }), opens, NOW).status).toBe("unverified");
    expect(deriveRoadStatus(road({ verifiedStatus: "blocked" }), opens, NOW).status).toBe("blocked");
  });

  it("does not treat a responder's open report as a check", () => {
    const d = deriveRoadStatus(road({ verifiedStatus: "blocked" }), [report({ status: "open", reporterRole: "volunteer" })], NOW);
    expect(d.status).toBe("blocked");
  });

  it("lets an open check expire after 24 hours", () => {
    const d = deriveRoadStatus(road({ verifiedAt: NOW - 25 * 60 * 60 * 1000 }), [], NOW);
    expect(d.status).toBe("unverified");
    expect(d.verified).toBe(false);
  });

  it("flags a responder's open check that waits for approval", () => {
    const d = deriveRoadStatus(road({ verifiedStatus: "blocked", pendingOpenAt: NOW - H, pendingOpenBy: "vol" }), [], NOW);
    expect(d.status).toBe("blocked");
    expect(d.pendingOpen).toBe(true);
  });

  it("ignores dismissed and merged reports", () => {
    const d = deriveRoadStatus(road(), [report({ dismissed: true }), report({ mergedInto: "x" })], NOW);
    expect(d.status).toBe("open");
  });
});

describe("verificationPriority", () => {
  it("ranks roads with more services cut higher", () => {
    const reps = [report({ status: "open" }), report({ status: "blocked" })];
    const a = road({ serviceIds: ["clinic", "school"] });
    const b = road({ id: "r1", serviceIds: [] });
    const pa = verificationPriority(a, deriveRoadStatus(a, reps, NOW), NOW);
    const pb = verificationPriority(b, deriveRoadStatus(b, reps, NOW), NOW);
    expect(pa).toBeGreaterThan(pb);
  });
});
