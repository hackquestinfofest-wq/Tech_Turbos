/**
 * SOS packet: one line of text, under 200 bytes, so it fits LoRa,
 * satellite short messages and SMS alike.
 *
 *   SL1|<mode>|<id>|<lat>|<lon>|<acc>|<utc>|<people>|<injured>|<battery>|<device>
 *
 * mode: S = real SOS, D = demo (real GPS, simulated channel), T = practice (fake position).
 */
export type PacketMode = "S" | "D" | "T";

export interface SosPacket {
  mode: PacketMode;
  id: string;
  lat: number;
  lon: number;
  accuracyM: number;
  at: number;
  people: number;
  injured: boolean;
  battery: number | null;
  device: string;
}

export const MAX_BYTES = 200;

const utc = (ms: number) => new Date(ms).toISOString().slice(0, 19).replace(/[-:]/g, "") + "Z";
const fromUtc = (s: string) =>
  Date.parse(`${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}T${s.slice(9, 11)}:${s.slice(11, 13)}:${s.slice(13, 15)}Z`);

export function encodePacket(p: SosPacket): string {
  const text = [
    "SL1",
    p.mode,
    p.id,
    p.lat.toFixed(6),
    p.lon.toFixed(6),
    Math.round(p.accuracyM),
    utc(p.at),
    Math.max(1, Math.min(99, Math.round(p.people))),
    p.injured ? 1 : 0,
    p.battery == null ? "-" : Math.round(p.battery * 100),
    p.device.slice(0, 8),
  ].join("|");
  if (new TextEncoder().encode(text).length > MAX_BYTES) throw new Error("packet-too-long");
  return text;
}

export function decodePacket(text: string): SosPacket | null {
  const f = text.trim().split("|");
  if (f.length !== 11 || f[0] !== "SL1" || !["S", "D", "T"].includes(f[1])) return null;
  const lat = Number(f[3]);
  const lon = Number(f[4]);
  const at = fromUtc(f[6]);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180 || Number.isNaN(at)) return null;
  return {
    mode: f[1] as PacketMode,
    id: f[2],
    lat,
    lon,
    accuracyM: Number(f[5]) || 0,
    at,
    people: Number(f[7]) || 1,
    injured: f[8] === "1",
    battery: f[9] === "-" ? null : Number(f[9]) / 100,
    device: f[10],
  };
}

/** Short random id: 6 letters and digits, enough to tell SOS calls apart. */
export function shortId(rand: () => number = Math.random): string {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => abc[Math.floor(rand() * abc.length)]).join("");
}

/** Control-room reply: the ids of up to 3 safe places in the shared map pack. */
export function encodeReply(sosId: string, placeIds: number[], at: number): string {
  return ["SLR", sosId, placeIds.slice(0, 3).join(","), utc(at)].join("|");
}

export function decodeReply(text: string): { sosId: string; placeIds: number[]; at: number } | null {
  const f = text.split("|");
  if (f.length !== 4 || f[0] !== "SLR") return null;
  const placeIds = f[2] ? f[2].split(",").map(Number).filter(Number.isInteger) : [];
  return { sosId: f[1], placeIds, at: fromUtc(f[3]) };
}

/** Priority for the control room: more people, injuries and longer silence come first. */
export function priority(p: SosPacket, now = Date.now()): number {
  const minutes = Math.max(0, (now - p.at) / 60000);
  return p.people * 10 + (p.injured ? 50 : 0) + Math.min(minutes, 240) / 4 + (p.mode === "T" ? -1000 : 0);
}
