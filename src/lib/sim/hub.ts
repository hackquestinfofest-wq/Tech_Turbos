/**
 * The village hub in the simulation. Two stand-ins, same interface:
 * - "server": scripts/hub.mjs on a laptop; phones reach it over the hub's Wi-Fi
 *   (standing in for the LoRa radio link).
 * - "local": this browser's storage, so a phone tab and a control-room tab in the
 *   same browser can talk with no server at all.
 */
export type ChannelId = "navic" | "satellite" | "lora" | "beacon" | "phone";

export interface HubRecord {
  packet: string;
  channel: ChannelId;
  receivedAt: number;
  reply?: string;
}

export interface Hub {
  kind: "server" | "local";
  postSos(packet: string, channel: ChannelId): Promise<void>;
  list(): Promise<HubRecord[]>;
  reply(sosId: string, reply: string): Promise<void>;
  replyFor(sosId: string): Promise<string | null>;
}

const KEY = "sl-sim-hub";
const idOf = (packet: string) => packet.split("|")[2];

function readLocal(): HubRecord[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

function writeLocal(rows: HubRecord[]) {
  localStorage.setItem(KEY, JSON.stringify(rows.slice(-200)));
}

export const localHub: Hub = {
  kind: "local",
  async postSos(packet, channel) {
    const rows = readLocal().filter((r) => idOf(r.packet) !== idOf(packet));
    writeLocal([...rows, { packet, channel, receivedAt: Date.now() }]);
  },
  async list() {
    return readLocal();
  },
  async reply(sosId, reply) {
    writeLocal(readLocal().map((r) => (idOf(r.packet) === sosId ? { ...r, reply } : r)));
  },
  async replyFor(sosId) {
    return readLocal().find((r) => idOf(r.packet) === sosId)?.reply ?? null;
  },
};

async function call(path: string, body?: unknown) {
  const res = await fetch(`/hub/api/${path}`, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(4000),
  });
  if (!res.ok) throw new Error("hub-unreachable");
  return res.json();
}

export const serverHub: Hub = {
  kind: "server",
  postSos: (packet, channel) => call("sos", { packet, channel }),
  list: () => call("sos"),
  reply: (sosId, reply) => call("reply", { sosId, reply }),
  replyFor: async (sosId) => (await call(`reply?id=${encodeURIComponent(sosId)}`)).reply ?? null,
};

/** The hub server answers /hub/api/ping; otherwise use this browser's storage. */
export async function findHub(): Promise<Hub> {
  try {
    const res = await fetch("/hub/api/ping", { signal: AbortSignal.timeout(1500) });
    if (res.ok && (await res.json()).hub === true) return serverHub;
  } catch {
    /* no server: fall through */
  }
  return localHub;
}

export const sosIdOf = idOf;
