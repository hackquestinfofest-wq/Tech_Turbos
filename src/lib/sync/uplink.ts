/**
 * Uplinks deliver outbox entries to the server. The sync engine does not care
 * which one is used. Phone-to-phone and village hub layers live in layers.ts.
 */
import type { OutboxEntry } from "../offline/outbox";
import type { FirebaseHandles } from "../firebase/client";

export type SendResult = "ok" | "conflict";

export interface Uplink {
  name: string;
  send(entry: OutboxEntry): Promise<SendResult>;
}

/** Sample mode: no server. Succeeds whenever the browser is online. */
export class DemoUplink implements Uplink {
  name = "demo";
  constructor(private delayMs = 400) {}
  async send(): Promise<SendResult> {
    await new Promise((r) => setTimeout(r, this.delayMs));
    if (typeof navigator !== "undefined" && !navigator.onLine) throw new Error("offline");
    return "ok";
  }
}

const COLLECTION: Record<OutboxEntry["kind"], string> = {
  report: "reports",
  verification: "verifications",
  routeCheck: "routeChecks",
  roadUpdate: "roads",
  reportUpdate: "reports",
  facilityUpdate: "facilities",
  villageUpdate: "villages",
  volunteerUpdate: "volunteers",
  alertRuleUpdate: "alertRules",
};

/**
 * Firestore. New records are created with the outbox id as document id, so a
 * retried send can never create a duplicate. A road update older than the
 * server's verified check is not applied and comes back as "conflict".
 */
export class FirestoreUplink implements Uplink {
  name = "firestore";
  constructor(private fb: Promise<FirebaseHandles>, private uid: () => string | null) {}

  async send(entry: OutboxEntry): Promise<SendResult> {
    const { db } = await this.fb;
    const fs = await import("firebase/firestore");
    const ref = fs.doc(db, COLLECTION[entry.kind], entry.recordId);
    const meta = { clientTimestamp: entry.clientTimestamp, deviceId: entry.deviceId, syncStatus: "synced" };

    if (entry.kind === "roadUpdate") {
      return fs.runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        const serverVerifiedAt = (snap.data()?.verifiedAt as number | undefined) ?? 0;
        if (snap.exists() && serverVerifiedAt > entry.clientTimestamp) return "conflict";
        tx.set(ref, entry.payload, { merge: true });
        return "ok";
      });
    }
    if (entry.kind === "report" || entry.kind === "verification" || entry.kind === "routeCheck") {
      const owner = entry.kind === "verification" ? { volunteerUid: this.uid() } : { reporterUid: this.uid() };
      await fs.setDoc(ref, { ...entry.payload, ...meta, ...owner });
      return "ok";
    }
    await fs.setDoc(ref, entry.payload, { merge: true });
    return "ok";
  }
}
