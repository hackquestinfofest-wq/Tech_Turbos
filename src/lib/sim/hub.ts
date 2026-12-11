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

async function call(base: string, path: string, body?: unknown) {
  const res = await fetch(`${base}/hub/api/${path}`, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(4000),
  });
  if (!res.ok) throw new Error("hub-unreachable");
  return res.json();
}

function serverHubAt(base: string): Hub {
  return {
    kind: "server",
    postSos: (packet, channel) => call(base, "sos", { packet, channel }),
    list: () => call(base, "sos"),
    reply: (sosId, reply) => call(base, "reply", { sosId, reply }),
    replyFor: async (sosId) => (await call(base, `reply?id=${encodeURIComponent(sosId)}`)).reply ?? null,
  };
}

export const serverHub: Hub = serverHubAt("");

/**
 * Where to look for the hub server: this page's own address first. During
 * development (npm run dev) also the hub on port 8080 of the same computer, so a
 * phone tab and a control-room tab share one hub whichever port they were opened on.
 */
const HUB_KEY = "sl-hub-url";
export const HUB_CHANGED = "sl-hub-changed";

/** "192.168.0.10:8080" -> "http://192.168.0.10:8080"; empty clears it. */
export function normalizeHubAddress(raw: string): string {
  const s = raw.trim().replace(/\/+$/, "");
  if (!s) return "";
  return /^https?:\/\//i.test(s) ? s : `http://${s}`;
}

/** A hub address typed in by hand (the Android app cannot find the laptop hub by itself). */
export function getHubAddress(): string {
  try {
    return localStorage.getItem(HUB_KEY) ?? "";
  } catch {
    return "";
  }
}

export function setHubAddress(raw: string): void {
  const v = normalizeHubAddress(raw);
  if (v) localStorage.setItem(HUB_KEY, v);
  else localStorage.removeItem(HUB_KEY);
  window.dispatchEvent(new Event(HUB_CHANGED));
}

function hubBases(): string[] {
  const bases = [""];
  const typed = getHubAddress();
  const set = process.env.NEXT_PUBLIC_HUB_URL;
  if (set) bases.unshift(set.replace(/\/$/, ""));
  else if (process.env.NODE_ENV !== "production" && location.port !== "8080") bases.push(`${location.protocol}//${location.hostname}:8080`);
  if (typed) bases.unshift(typed);
  return bases;
}

/** The hub server answers /hub/api/ping; otherwise use this browser's storage. */
export async function findHub(): Promise<Hub> {
  for (const base of hubBases()) {
    try {
      const res = await fetch(`${base}/hub/api/ping`, { signal: AbortSignal.timeout(1500) });
      if (res.ok && (await res.json()).hub === true) return base ? serverHubAt(base) : serverHub;
    } catch {
      /* not here: try the next one */
    }
  }
  return localHub;
}

export const sosIdOf = idOf;
