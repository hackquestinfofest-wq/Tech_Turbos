import { describe, expect, it } from "vitest";
import type { OutboxEntry } from "../offline/outbox";
import { FallbackUplink, HubUplink, NearbyConnectionsTransport } from "./layers";
import type { Uplink } from "./uplink";

const entry = { id: "ob-1", kind: "report" } as OutboxEntry;
const failing = (name: string): Uplink => ({ name, send: async () => { throw new Error(`${name} down`); } });
const working = (name: string, result: "ok" | "conflict" = "ok"): Uplink => ({ name, send: async () => result });

describe("sync layers 2 and 3 (stubs)", () => {
  it("phone-to-phone says it is not available yet", async () => {
    const nearby = new NearbyConnectionsTransport();
    expect(await nearby.isAvailable()).toBe(false);
    await expect(nearby.start()).rejects.toThrow();
  });

  it("the hub is never reachable yet, so sending falls through", async () => {
    const hub = new HubUplink("http://hub.local:8787");
    expect(await hub.isReachable()).toBe(false);
    await expect(hub.send(entry)).rejects.toThrow();
  });
});

describe("FallbackUplink", () => {
  it("uses the first uplink that works", async () => {
    expect(await new FallbackUplink([failing("firestore"), working("hub", "conflict")]).send(entry)).toBe("conflict");
    expect(new FallbackUplink([failing("a"), working("b")]).name).toBe("a+b");
  });

  it("keeps the entry on the phone when every uplink fails", async () => {
    await expect(new FallbackUplink([failing("firestore"), new HubUplink()]).send(entry)).rejects.toThrow("No village hub set up");
  });
});
