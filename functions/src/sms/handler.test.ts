// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { createSeed } from "../../../src/lib/data/seed";
import { readSms } from "./fields";
import { handleSms, type IncomingSms, type SmsDeps } from "./handler";

const roads = createSeed(0).roads;
const sms = (text: string, over: Partial<IncomingSms> = {}): IncomingSms => ({
  senderId: "sms-abc", phone: "+919000000001", text, messageId: "m1", receivedAt: 1_000, ...over,
});
function deps(roster: string[] | null = null): SmsDeps & { saved: unknown[] } {
  const saved: unknown[] = [];
  return { roads, saved, volunteerVillages: vi.fn(async () => roster), saveReport: vi.fn(async (r) => (saved.push(r), "created" as const)) };
}

describe("SMS webhook handler", () => {
  it('saves "BLOCK <ROAD>" as a blocked report and thanks the sender', async () => {
    const d = deps();
    const result = await handleSms(sms("BLOCK SHEL"), d);
    const road = roads.find((r) => r.shortCode === "SHEL")!;
    expect(d.saved).toEqual([{
      id: "sms-m1", roadId: road.id, villageId: road.villageId, status: "blocked", clientTimestamp: 1_000,
      deviceId: "sms-abc", syncStatus: "synced", source: "sms", reporterRole: "unverified",
    }]);
    expect(result.reply).toBe(`SaarthiLink: thank you. ${road.name} reported BLOCKED. A volunteer will check.`);
  });

  it('saves "OPEN <ROAD>" as an open report', async () => {
    const d = deps();
    const result = await handleSms(sms("open kasarde"), d);
    expect(d.saved[0]).toMatchObject({ status: "open", roadId: "r-kasarde" });
    expect(result.reply).toContain("reported OPEN");
  });

  it("gives volunteers on the roster their trust, only in their own villages", async () => {
    const shel = roads.find((r) => r.shortCode === "SHEL")!;
    const own = deps([shel.villageId]);
    await handleSms(sms("BLOCK SHEL"), own);
    expect(own.saved[0]).toMatchObject({ reporterRole: "volunteer" });
    const other = deps(["somewhere-else"]);
    await handleSms(sms("BLOCK SHEL"), other);
    expect(other.saved[0]).toMatchObject({ reporterRole: "unverified" });
  });

  it("replies with help and saves nothing for other texts", async () => {
    for (const text of ["HELLO", "BLOCK", "what is open"]) {
      const d = deps();
      expect((await handleSms(sms(text), d)).reply).toBe("SaarthiLink: send BLOCK <ROAD> or OPEN <ROAD>. Example: BLOCK SHEL");
      expect(d.saved).toEqual([]);
    }
  });

  it("names the road codes when the road is not found", async () => {
    const d = deps();
    const result = await handleSms(sms("BLOCK MOON"), d);
    expect(result.reply).toMatch(/^SaarthiLink: road MOON not found\. Road codes: .*SHEL/);
    expect(d.saved).toEqual([]);
  });

  it("keeps every reply within one SMS (160 characters)", async () => {
    for (const text of ["BLOCK SHEL", "OPEN KASARDE", "HELLO", "BLOCK MOON", "BLOCK K"]) {
      expect((await handleSms(sms(text), deps())).reply.length).toBeLessThanOrEqual(160);
    }
  });
});

describe("gateway fields", () => {
  it("reads the common field names from JSON or form posts", () => {
    expect(readSms({ from: "+91 90000 00001", text: "BLOCK SHEL", id: "x" })).toEqual({ from: "+91 90000 00001", text: "BLOCK SHEL", id: "x", receivedAt: undefined });
    expect(readSms({ msisdn: "919000000001", message: "OPEN SHEL", receivedAt: "1700000000000" })).toMatchObject({ text: "OPEN SHEL", receivedAt: 1_700_000_000_000 });
    expect(readSms({ From: "9000000001", Body: "OPEN SHEL", MessageSid: "SM1" })).toMatchObject({ id: "SM1" });
    expect(readSms({ text: "no sender" })).toBeNull();
    expect(readSms(null)).toBeNull();
  });
});
