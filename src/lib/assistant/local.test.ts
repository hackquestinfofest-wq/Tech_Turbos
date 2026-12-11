import { describe, expect, it } from "vitest";
import { createSeed } from "../data/seed";
import { deriveRoadStatus } from "../status";
import { placeAnswers, roadsAnswer } from "./local";

const now = Date.now();
const seed = createSeed(now);
const village = seed.villages.find((v) => v.id === "shelwadi");
const statusesOf = (roads = seed.roads) => new Map(roads.map((r) => [r.id, deriveRoadStatus(r, seed.reports, now)]));

describe("placeAnswers", () => {
  it("reaches the clinic only by a road a responder checked open", () => {
    const phc = placeAnswers("clinic", village, seed.facilities, seed.roads, statusesOf()).find((a) => a.facility.id === "f-phc")!;
    expect(phc.access).toBe("reachable");
    expect(statusesOf().get(phc.road!.id)?.verified).toBe(true);
  });

  it("says not checked, never reachable, when no road to it is checked", () => {
    const unchecked = seed.roads.map((r) => ({ ...r, verifiedStatus: null, verifiedAt: null }));
    const answers = placeAnswers("clinic", village, seed.facilities, unchecked, statusesOf(unchecked));
    expect(answers.every((a) => a.access !== "reachable")).toBe(true);
  });

  it("says cut off when every road to it is blocked", () => {
    const blocked = seed.roads.map((r) => ({ ...r, verifiedStatus: "blocked" as const, verifiedAt: now }));
    const phc = placeAnswers("clinic", village, seed.facilities, blocked, statusesOf(blocked)).find((a) => a.facility.id === "f-phc")!;
    expect(phc.access).toBe("cutOff");
  });

  it("leaves out places the panchayat has not approved", () => {
    const answers = placeAnswers("clinic", village, seed.facilities, seed.roads, statusesOf());
    expect(answers.map((a) => a.facility.id)).not.toContain("f-subcentre");
  });
});

describe("roadsAnswer", () => {
  it("lists only checked-open roads and counts the rest", () => {
    const answer = roadsAnswer("shelwadi", seed.roads, statusesOf());
    expect(answer.open.every((o) => statusesOf().get(o.road.id)?.verified)).toBe(true);
    expect(answer.open.length + answer.others).toBe(seed.roads.filter((r) => r.villageId === "shelwadi").length);
  });
});
