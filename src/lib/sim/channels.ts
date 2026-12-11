import type { ChannelId, Hub } from "./hub";

export type ChannelState = "ready" | "unsupported" | "notPaired" | "noHub" | "statusOnly";

export interface Channel {
  id: ChannelId;
  check(): Promise<ChannelState>;
  send(packet: string): Promise<void>;
}

/** Order from the brief: NavIC, satellite messenger, LoRa, 406 MHz beacon, then save on phone. */
export const ORDER: ChannelId[] = ["navic", "satellite", "lora", "beacon"];

export interface SendResult {
  channel: ChannelId | null;
  tried: { id: ChannelId; state: ChannelState }[];
}

/** Tries each channel in order and stops at the first that is ready and sends. */
export async function sendThroughChannels(packet: string, channels: Channel[]): Promise<SendResult> {
  const tried: SendResult["tried"] = [];
  const byId = new Map(channels.map((c) => [c.id, c]));
  for (const id of ORDER) {
    const c = byId.get(id);
    if (!c) continue;
    let state: ChannelState;
    try {
      state = await c.check();
    } catch {
      state = "noHub";
    }
    tried.push({ id, state });
    if (state !== "ready") continue;
    try {
      await c.send(packet);
      return { channel: id, tried };
    } catch {
      tried[tried.length - 1].state = "noHub";
    }
  }
  return { channel: null, tried };
}

const never = async () => {
  throw new Error("cannot-send");
};

/**
 * Simulated channels. NavIC, satellite and the beacon need hardware this demo
 * does not have; LoRa is simulated by the hub link.
 */
export function simulatedChannels(hub: () => Promise<Hub | null>): Channel[] {
  return [
    { id: "navic", check: async () => "unsupported", send: never },
    { id: "satellite", check: async () => "notPaired", send: never },
    {
      id: "lora",
      check: async () => ((await hub()) ? "ready" : "noHub"),
      send: async (packet) => {
        const h = await hub();
        if (!h) throw new Error("hub-unreachable");
        await h.postSos(packet, "lora");
      },
    },
    { id: "beacon", check: async () => "statusOnly", send: never },
  ];
}

const OUTBOX = "sl-sim-outbox";

export function savedOnPhone(): string[] {
  try {
    return JSON.parse(localStorage.getItem(OUTBOX) ?? "[]");
  } catch {
    return [];
  }
}

export function saveOnPhone(packet: string) {
  localStorage.setItem(OUTBOX, JSON.stringify([...savedOnPhone().filter((p) => p !== packet), packet]));
}

/** Retries packets saved on the phone. Returns the ones that went out. */
export async function retrySaved(channels: Channel[]): Promise<{ packet: string; channel: ChannelId }[]> {
  const sent: { packet: string; channel: ChannelId }[] = [];
  for (const packet of savedOnPhone()) {
    const r = await sendThroughChannels(packet, channels);
    if (r.channel) sent.push({ packet, channel: r.channel });
  }
  if (sent.length) localStorage.setItem(OUTBOX, JSON.stringify(savedOnPhone().filter((p) => !sent.some((s) => s.packet === p))));
  return sent;
}
