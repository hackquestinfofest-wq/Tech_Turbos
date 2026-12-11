import type { ChannelId } from "./hub";
import type { ChannelState } from "./channels";

/** What this phone remembers about its latest SOS. */
export interface SentState {
  id: string;
  packet: string;
  channel: ChannelId | null;
  tried: { id: ChannelId; state: ChannelState }[];
  createdAt: number;
  sentAt: number | null;
}

const KEY = "sl-sim-sos";

export const SENT_KEY = KEY;

export function parseSent(raw: string | null): SentState | null {
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** A short id for this phone, kept for the packet's device field. */
export function deviceId(): string {
  let id = localStorage.getItem("sl-sim-device");
  if (!id) {
    id = Math.random().toString(36).slice(2, 10).padEnd(8, "0");
    localStorage.setItem("sl-sim-device", id);
  }
  return id;
}

export async function batteryLevel(): Promise<number | null> {
  try {
    const nav = navigator as Navigator & { getBattery?: () => Promise<{ level: number }> };
    return nav.getBattery ? (await nav.getBattery()).level : null;
  } catch {
    return null;
  }
}
