import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ORDER, sendThroughChannels, type Channel } from "./channels";
import { decodeGraph, decodePlaces, type RawRoads } from "./pack";
import { MAX_BYTES, decodePacket, decodeReply, encodePacket, encodeReply, priority, type SosPacket } from "./packet";
import { findRoutes } from "./route";
import { SAMPLE_ZONES, blockedEdges, inZone, type DangerZone } from "./zones";

const packet: SosPacket = {
  mode: "D", id: "AB12CD", lat: 15.531234567, lon: 74.137289, accuracyM: 8.4,
  at: Date.UTC(2026, 6, 14, 3, 25, 9), people: 4, injured: true, battery: 0.37, device: "a1b2c3d4e5",
};

describe("SOS packet", () => {
  it("keeps 6 decimal places and round-trips", () => {
    const text = encodePacket(packet);
    expect(text).toBe("SL1|D|AB12CD|15.531235|74.137289|8|20260714T032509Z|4|1|37|a1b2c3d4");
    expect(decodePacket(text)).toMatchObject({ ...packet, lat: 15.531235, accuracyM: 8, device: "a1b2c3d4" });
  });

  it("stays under 200 bytes even at the widest values", () => {
    const text = encodePacket({ ...packet, lat: -89.999999, lon: -179.999999, accuracyM: 99999, people: 999, battery: 1, device: "x".repeat(40) });
    expect(new TextEncoder().encode(text).length).toBeLessThanOrEqual(MAX_BYTES);
  });

  it("rejects broken packets", () => {
    expect(decodePacket("hello")).toBeNull();
    expect(decodePacket("SL1|X|A|1|2|3|20260101T000000Z|1|0|-|d")).toBeNull();
    expect(decodePacket("SL1|S|A|95|2|3|20260101T000000Z|1|0|-|d")).toBeNull();
  });

  it("encodes a control-room reply as place ids", () => {
    const at = Date.UTC(2026, 6, 14, 4, 0, 0);
    expect(decodeReply(encodeReply("AB12CD", [5, 9, 12, 40], at))).toEqual({ sosId: "AB12CD", placeIds: [5, 9, 12], at });
  });

  it("ranks injured and larger groups first, practice last", () => {
    const now = packet.at;
    const one = priority({ ...packet, people: 1, injured: false }, now);
    expect(priority(packet, now)).toBeGreaterThan(one);
    expect(priority({ ...packet, mode: "T" }, now)).toBeLessThan(one);
  });
});

describe("channel fallback", () => {
  const make = (id: Channel["id"], state: Awaited<ReturnType<Channel["check"]>>, log: string[]): Channel => ({
    id,
    check: async () => {
      log.push(id);
      return state;
    },
    send: async () => {
      log.push(`send:${id}`);
    },
  });

  it("tries NavIC, satellite, LoRa, beacon in that order", async () => {
    const log: string[] = [];
    const r = await sendThroughChannels("p", [make("beacon", "statusOnly", log), make("lora", "noHub", log), make("satellite", "notPaired", log), make("navic", "unsupported", log)]);
    expect(log).toEqual(ORDER);
    expect(r.channel).toBeNull();
  });

  it("stops at the first ready channel", async () => {
    const log: string[] = [];
    const r = await sendThroughChannels("p", [make("navic", "unsupported", log), make("satellite", "ready", log), make("lora", "ready", log)]);
    expect(r.channel).toBe("satellite");
    expect(log).toEqual(["navic", "satellite", "send:satellite"]);
  });

  it("moves on when a ready channel fails to send", async () => {
    const bad: Channel = { id: "satellite", check: async () => "ready", send: async () => Promise.reject(new Error("x")) };
    const r = await sendThroughChannels("p", [bad, make("lora", "ready", [])]);
    expect(r.channel).toBe("lora");
  });

  it("never sends on the beacon (status only)", async () => {
    const log: string[] = [];
    const r = await sendThroughChannels("p", [make("beacon", "statusOnly", log)]);
    expect(r.channel).toBeNull();
    expect(log).not.toContain("send:beacon");
  });
});

describe("routing", () => {
  // A ladder: two parallel roads A (top) and B (bottom) joined at both ends.
  //   0 --A-- 1 --A-- 2
  //   |               |
  //   3 ------B------ 4     place at node 2
  const raw: RawRoads = {
    q: 100000,
    nodes: [1550000, 7400000, 1550000, 7401000, 1550000, 7402000, 1549000, 7400000, 1549000, 7402000],
    edges: [
      [0, 1, 1070, 2, 0, []],
      [1, 2, 1070, 2, 0, []],
      [0, 3, 1110, 2, 1, []],
      [3, 4, 2140, 2, 1, []],
      [4, 2, 1110, 2, 1, []],
    ],
    names: ["Road A", "Road B"],
  };
  const g = decodeGraph(raw);
  const places = decodePlaces({ safe: [["shelter", "Hill school", 15.5, 74.02]] });
  const zone: DangerZone = { id: "z", type: "floodRoad", place: "x", lat: 15.5, lon: 74.01, radiusM: 100, source: "test", date: "2026-01-01", reviewer: null };

  it("takes the shortest road when nothing is blocked", () => {
    const [r] = findRoutes(g, [15.5, 74.0], places, new Uint8Array(5), [], { mode: "car" });
    expect(r.steps.map((s) => s.road)).toEqual(["Road A"]);
  });

  it("never passes through a danger zone", () => {
    const [r] = findRoutes(g, [15.5, 74.0], places, blockedEdges(g, [zone]), [zone], { mode: "car" });
    expect(new Set(r.steps.map((s) => s.road))).toEqual(new Set(["Road B"]));
    // The detour goes round the zone: each change of direction is its own step.
    expect(r.steps[0].turn).toBe("start");
    expect(r.steps.slice(1).every((s) => s.turn === "left" || s.turn === "right")).toBe(true);
    expect(r.steps.at(-1)!.at).toEqual([15.5, 74.02]);
    expect(r.points.some((p) => inZone(p, zone))).toBe(false);
  });

  it("returns nothing when every road is cut", () => {
    const all = new Uint8Array(5).fill(1);
    expect(findRoutes(g, [15.5, 74.0], places, all, [], { mode: "foot" })).toEqual([]);
  });

  it("on the real Goa pack, no route from Valpoi enters any sample zone", () => {
    const pack = decodeGraph(JSON.parse(readFileSync("public/packs/goa/roads.json", "utf8")));
    const goaPlaces = decodePlaces(JSON.parse(readFileSync("public/packs/goa/places.json", "utf8")));
    const blocked = blockedEdges(pack, SAMPLE_ZONES);
    const routes = findRoutes(pack, [15.535, 74.142], goaPlaces, blocked, SAMPLE_ZONES, { mode: "car", limit: 5 });
    expect(routes.length).toBeGreaterThan(0);
    const avoid = SAMPLE_ZONES.filter((z) => z.type !== "noSignal");
    for (const r of routes) expect(r.points.slice(1, -1).some((p) => avoid.some((z) => inZone(p, z)))).toBe(false);
  });
});
