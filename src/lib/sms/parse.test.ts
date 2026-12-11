import { describe, expect, it } from "vitest";
import { createSeed } from "../data/seed";
import { matchRoad, parseSms } from "./parse";

const roads = createSeed(0).roads;

describe("parseSms", () => {
  it('reads "BLOCK <ROAD>"', () => {
    expect(parseSms("BLOCK SHEL")).toEqual({ ok: true, status: "blocked", road: "SHEL" });
  });

  it('reads "OPEN <ROAD>"', () => {
    expect(parseSms("OPEN SHEL")).toEqual({ ok: true, status: "open", road: "SHEL" });
  });

  it("ignores case, extra spaces and punctuation", () => {
    expect(parseSms("  block   shel. ")).toEqual({ ok: true, status: "blocked", road: "SHEL" });
    expect(parseSms("Open: river-bridge!")).toEqual({ ok: true, status: "open", road: "RIVER BRIDGE" });
    expect(parseSms("blocked kasarde")).toMatchObject({ status: "blocked" });
    expect(parseSms("OPENED kasarde")).toMatchObject({ status: "open" });
  });

  it("needs a road after the word", () => {
    expect(parseSms("BLOCK")).toEqual({ ok: false, reason: "noRoad" });
    expect(parseSms("OPEN   ")).toEqual({ ok: false, reason: "noRoad" });
  });

  it("refuses anything else", () => {
    expect(parseSms("HELLO")).toEqual({ ok: false, reason: "unknownCommand" });
    expect(parseSms("")).toEqual({ ok: false, reason: "unknownCommand" });
    expect(parseSms("BLOCKSHEL")).toEqual({ ok: false, reason: "unknownCommand" });
    expect(parseSms("is shel blocked")).toEqual({ ok: false, reason: "unknownCommand" });
  });
});

describe("matchRoad", () => {
  it("finds a road by its SMS code", () => {
    expect(matchRoad("SHEL", roads)).toMatchObject({ ok: true, road: { shortCode: "SHEL" } });
    expect(matchRoad("KASARDE", roads)).toMatchObject({ ok: true, road: { shortCode: "KASARDE" } });
  });

  it("finds a road by the start of its name or code when only one fits", () => {
    expect(matchRoad("RIVER BRIDGE", roads)).toMatchObject({ ok: true, road: { shortCode: "BRIDGE" } });
    expect(matchRoad("AMB", roads)).toMatchObject({ ok: true, road: { shortCode: "AMBE" } });
  });

  it("lists codes when the road is unknown or more than one fits", () => {
    const unknown = matchRoad("MOON", roads);
    expect(unknown).toMatchObject({ ok: false, reason: "unknownRoad" });
    expect(unknown.ok ? [] : unknown.codes).toContain("SHEL");
    const two = matchRoad("K", roads);
    expect(two).toMatchObject({ ok: false, reason: "ambiguous" });
  });
});
