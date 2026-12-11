/**
 * Sync layers 2 and 3 (SPEC.md › OFFLINE AND SYNC). Both are interfaces with
 * stubs for now: the app runs with layer 1 (phone + Firestore), layer 4 (SMS)
 * and layer 5 (courier file). They plug into the same outbox and bundle
 * format, so adding them later does not change how reports are stored.
 *
 *   2. Phone-to-phone: reports hop between phones (store and forward) until
 *      one reaches the internet. Android Nearby Connections API.
 *   3. Village hub: a Raspberry Pi or laptop on local Wi-Fi collects reports
 *      and syncs them when its own uplink returns.
 */
import type { OutboxEntry } from "../offline/outbox";
import type { Bundle } from "./bundle";
import type { SendResult, Uplink } from "./uplink";

// ---------------------------------------------------------------------------
// Layer 2: phone-to-phone
// ---------------------------------------------------------------------------

export interface Peer {
  id: string;
  /** Short name the other phone shows, e.g. "Asha's phone" */
  name: string;
}

/**
 * A nearby-phone transport. Phones exchange the same Bundle a courier file
 * holds; a received bundle is imported with importBundle(text, "nearby"), and
 * the reports are forwarded again from this phone until one phone has signal.
 */
export interface PeerTransport {
  name: string;
  /** False on the web and on phones without the native plugin */
  isAvailable(): Promise<boolean>;
  /** Make this phone visible and look for others running SaarthiLink. */
  start(onPeer: (peer: Peer) => void, onBundle: (bundle: Bundle, from: Peer) => void): Promise<void>;
  send(peer: Peer, bundle: Bundle): Promise<void>;
  stop(): Promise<void>;
}

/**
 * TODO(layer 2): Capacitor plugin around Android's Nearby Connections API
 * (com.google.android.gms:play-services-nearby):
 *  - Strategy.P2P_CLUSTER, service id "in.saarthilink.sync";
 *  - advertise and discover together while the Profile screen is open, or
 *    from a foreground service while reports are waiting;
 *  - send the bundle as a Payload.Type.BYTES (split above 32 KB) or FILE;
 *  - ask for Bluetooth/Nearby Wi-Fi permissions with a plain-language reason;
 *  - iOS has no equivalent; use the courier file there.
 * Until then a courier file (Profile › Share without internet) can be sent
 * to a nearby phone by Bluetooth from the phone's Downloads.
 */
export class NearbyConnectionsTransport implements PeerTransport {
  name = "nearby";
  async isAvailable() {
    return false;
  }
  async start() {
    throw new Error("Nearby Connections is not available yet");
  }
  async send() {
    throw new Error("Nearby Connections is not available yet");
  }
  async stop() {}
}

// ---------------------------------------------------------------------------
// Layer 3: village hub
// ---------------------------------------------------------------------------

/**
 * A hub on the village Wi-Fi. It accepts outbox entries like the server does
 * and forwards them when its own uplink returns.
 *
 * TODO(layer 3): hub service (Node on a Raspberry Pi, solar + battery):
 *  - find it with mDNS "_saarthilink._tcp.local" or a fixed address such as
 *    http://hub.local:8787 printed on a sticker;
 *  - POST /outbox takes one entry and answers {"result":"ok"|"conflict"};
 *    GET /snapshot serves the latest roads so phones refresh without internet;
 *  - the hub stores entries in SQLite and replays them to Firestore with a
 *    service account, keeping each entry's id, clientTimestamp and deviceId;
 *  - pair phones with the hub using a QR code so strangers cannot post to it;
 *  - the web app needs HTTPS to call it: serve the hub with a local certificate,
 *    or call it from the native (Capacitor) app only.
 */
export class HubUplink implements Uplink {
  name = "hub";
  constructor(private baseUrl: string | null = null) {}

  async isReachable(): Promise<boolean> {
    return false; // TODO(layer 3): GET `${baseUrl}/health` with a 2 s timeout
  }

  async send(entry: OutboxEntry): Promise<SendResult> {
    void entry;
    throw new Error(this.baseUrl ? "Village hub is not available yet" : "No village hub set up");
  }
}

/**
 * Tries each uplink in order: the internet first, then the hub. The first one
 * that accepts the entry wins; if all fail, the entry stays on the phone.
 */
export class FallbackUplink implements Uplink {
  name: string;
  constructor(private uplinks: Uplink[]) {
    this.name = uplinks.map((u) => u.name).join("+");
  }

  async send(entry: OutboxEntry): Promise<SendResult> {
    let last: unknown = new Error("No uplink");
    for (const uplink of this.uplinks) {
      try {
        return await uplink.send(entry);
      } catch (error) {
        last = error;
      }
    }
    throw last;
  }
}
