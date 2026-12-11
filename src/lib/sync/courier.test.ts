import { IDBFactory } from "fake-indexeddb";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSeed } from "../data/seed";
import { getState, resetStore } from "../data/store";
import { resetDbForTests } from "../offline/db";
import { enqueue, listOutbox, type OutboxEntry } from "../offline/outbox";
import { buildBundle, parseBundle, type Bundle } from "./bundle";
import { changeTime, conflictRecord, isLate, roadIdOf } from "./conflict";
import { exportBundle, importBundle } from "./courier";
import { DemoUplink, wasCarried } from "./uplink";

// The import path calls flush(); keep the engine out of these tests.
vi.mock("./engine", () => ({ flush: vi.fn(async () => {}) }));

const NOW = Date.UTC(2026, 11, 11, 10);
const H = 60 * 60 * 1000;
const known = { roadIds: new Set(["r-shel", "r-bridge"]), villageIds: new Set(["shelwadi"]) };

function entry(over: Partial<OutboxEntry> = {}): OutboxEntry {
  return {
    id: "ob-1",
    kind: "report",
    recordId: "rep-1",
    payload: { id: "rep-1", roadId: "r-shel", villageId: "shelwadi", status: "blocked", reporterRole: "volunteer", note: "Tree down" },
    clientTimestamp: NOW - H,
    deviceId: "dev-a",
    syncStatus: "saved",
    attempts: 0,
    via: "app",
    ...over,
  };
}

const fileOf = (entries: Partial<Bundle["entries"][number]>[], over: Partial<Bundle> = {}) =>
  JSON.stringify({ format: "saarthilink-bundle", version: 1, createdAt: NOW, fromDevice: "dev-a", entries, ...over });

describe("courier bundle format", () => {
  it("holds only waiting reports and route checks, with time and device", () => {
    const b = buildBundle(
      [
        entry(),
        entry({ id: "ob-2", syncStatus: "synced" }),
        entry({ id: "ob-3", kind: "roadUpdate", recordId: "r-shel" }),
        entry({ id: "ob-4", kind: "verification", recordId: "ver-1" }),
        entry({ id: "ob-5", kind: "routeCheck", recordId: "rc-1", payload: { routeId: "alt-1", roadIds: ["r-shel"], villageId: "shelwadi", at: NOW } }),
      ],
      "dev-a",
      NOW,
    );
    expect(b.entries.map((e) => e.id)).toEqual(["ob-1", "ob-5"]);
    expect(b.entries[0]).toMatchObject({ clientTimestamp: NOW - H, deviceId: "dev-a" });
  });

  it("rejects files that are not SaarthiLink files", () => {
    expect(parseBundle("not json", known, NOW)).toBeNull();
    expect(parseBundle(JSON.stringify({ hello: 1 }), known, NOW)).toBeNull();
    expect(parseBundle(fileOf([], { version: 2 as 1 }), known, NOW)).toBeNull();
  });

  it("downgrades carried reports to the lowest trust and drops unknown fields", () => {
    const e = buildBundle([entry({ payload: { ...entry().payload, isAdmin: true, gps: [16, 73.7] } })], "dev-a", NOW).entries[0];
    const parsed = parseBundle(fileOf([e]), known, NOW)!;
    expect(parsed.skipped).toBe(0);
    expect(parsed.entries[0].payload).toEqual({
      id: "rep-1", roadId: "r-shel", villageId: "shelwadi", status: "blocked", clientTimestamp: NOW - H,
      deviceId: "dev-a", source: "courier", reporterRole: "unverified", note: "Tree down", gps: [16, 73.7],
    });
  });

  it("skips entries that are unknown, malformed, too old or from the future", () => {
    const good = buildBundle([entry()], "dev-a", NOW).entries[0];
    const parsed = parseBundle(
      fileOf([
        good,
        { ...good, id: "x1", payload: { ...good.payload, roadId: "r-mars" } },
        { ...good, id: "x2", payload: { ...good.payload, status: "maybe" } },
        { ...good, id: "x3", clientTimestamp: NOW - 40 * 24 * H },
        { ...good, id: "x4", clientTimestamp: NOW + 2 * H },
        { ...good, id: "bad id!" },
        { ...good, id: "x6", kind: "roadUpdate" as never },
        { ...good, id: "x7", payload: { ...good.payload, photo: "javascript:alert(1)" } },
      ]),
      known,
      NOW,
    )!;
    expect(parsed.entries.map((e) => e.id)).toEqual(["ob-1", "x7"]);
    expect(parsed.entries[1].payload.photo).toBeUndefined();
    expect(parsed.skipped).toBe(6);
  });
});

describe("courier export and import on the phone", () => {
  beforeEach(() => {
    globalThis.indexedDB = new IDBFactory();
    resetDbForTests();
    resetStore(createSeed(NOW));
  });

  it("export marks entries, keeps them waiting, and says when there is nothing", async () => {
    expect(await exportBundle(NOW)).toBeNull();
    await enqueue(entry());
    const result = (await exportBundle(NOW))!;
    expect(result.count).toBe(1);
    expect(result.fileName).toMatch(/^saarthilink-reports-\d{8}-\d{4}\.json$/);
    const [saved] = await listOutbox();
    expect(saved).toMatchObject({ syncStatus: "saved", exportedAt: NOW });
    expect(wasCarried(saved)).toBe(true);
  });

  it("import adds the report with its original time and device, once", async () => {
    const before = getState().snapshot.reports.length;
    const file = fileOf(buildBundle([entry({ recordId: "rep-far", payload: { ...entry().payload, id: "rep-far" } })], "dev-a", NOW).entries);
    expect(await importBundle(file)).toEqual({ added: 1, skipped: 0 });
    expect(await importBundle(file)).toEqual({ added: 0, skipped: 1 });

    const reports = getState().snapshot.reports;
    expect(reports).toHaveLength(before + 1);
    expect(reports[0]).toMatchObject({ id: "rep-far", deviceId: "dev-a", clientTimestamp: NOW - H, source: "courier", reporterRole: "unverified" });
    const [queued] = await listOutbox();
    expect(queued).toMatchObject({ id: "ob-1", via: "courier", deviceId: "dev-a", syncStatus: "saved" });
  });

  it("import refuses a file that is not a reports file", async () => {
    expect(await importBundle("{}")).toBeNull();
  });
});

describe("late changes become conflict records", () => {
  const check = (at: number, outcome = "open") =>
    entry({ kind: "verification", recordId: "ver-1", payload: { roadId: "r-shel", villageId: "shelwadi", outcome, at }, clientTimestamp: at });

  it("only status changes can conflict", () => {
    expect(roadIdOf(check(1))).toBe("r-shel");
    expect(roadIdOf(check(1, "unable"))).toBeNull();
    expect(roadIdOf(entry({ kind: "roadUpdate", recordId: "r-shel", payload: { name: "New name" } }))).toBeNull();
    expect(roadIdOf(entry({ kind: "roadUpdate", recordId: "r-shel", payload: { verifiedStatus: "open", verifiedAt: 5 } }))).toBe("r-shel");
    expect(roadIdOf(entry())).toBeNull();
  });

  it("uses the time of the check, not when it was queued", () => {
    expect(changeTime(entry({ kind: "verification", payload: { at: 42 }, clientTimestamp: 99 }))).toBe(42);
    expect(isLate(check(NOW - 2 * H), NOW - H)).toBe(true);
    expect(isLate(check(NOW), NOW - H)).toBe(false);
    expect(isLate(check(NOW), null)).toBe(false);
  });

  it("keeps what the late change said, its time and device", () => {
    expect(conflictRecord(check(NOW - 2 * H), NOW - H, "vol-1", NOW)).toEqual({
      id: "ob-1", kind: "verification", roadId: "r-shel", villageId: "shelwadi", claimed: "open",
      clientTimestamp: NOW - 2 * H, deviceId: "dev-a", serverVerifiedAt: NOW - H, detectedAt: NOW, reporterUid: "vol-1",
    });
  });

  it("the sample-mode uplink reports a conflict and keeps the record", async () => {
    const kept: unknown[] = [];
    const up = new DemoUplink(0, () => NOW - H, (r) => kept.push(r));
    expect(await up.send(check(NOW - 2 * H))).toBe("conflict");
    expect(await up.send(check(NOW))).toBe("ok");
    expect(await up.send(entry())).toBe("ok");
    expect(kept).toHaveLength(1);
  });
});
