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
    const result = await this.sendRecord(entry);
    if (entry.audit) await this.sendAudit(entry);
    return result;
  }

  private async sendRecord(entry: OutboxEntry): Promise<SendResult> {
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
    if (entry.kind === "verification") {
      // The check and the road's new status are written together. A check older
      // than the road's latest one is still recorded, but does not change the road.
      const payload = entry.payload as { roadId: string; outcome: string; at: number };
      const roadRef = fs.doc(db, "roads", payload.roadId);
      return fs.runTransaction(db, async (tx) => {
        const road = await tx.get(roadRef);
        tx.set(ref, { ...entry.payload, ...meta, volunteerUid: this.uid() });
        if (payload.outcome === "unable") return "ok";
        const serverVerifiedAt = (road.data()?.verifiedAt as number | undefined) ?? 0;
        if (serverVerifiedAt > payload.at) return "conflict";
        tx.update(roadRef, { verifiedStatus: payload.outcome, verifiedAt: payload.at, verifiedBy: this.uid() });
        return "ok";
      });
    }
    if (entry.kind === "report" || entry.kind === "routeCheck") {
      await fs.setDoc(ref, { ...entry.payload, ...meta, reporterUid: this.uid() });
      return "ok";
    }
    await fs.setDoc(ref, entry.payload, { merge: true });
    return "ok";
  }

  /**
   * Audit entries are append-only and keep their id, so a retry cannot add a
   * second copy. Rewriting one that already arrived is refused by the rules
   * (no updates): that refusal means it is already saved.
   */
  private async sendAudit(entry: OutboxEntry) {
    const { db } = await this.fb;
    const fs = await import("firebase/firestore");
    try {
      await fs.setDoc(fs.doc(db, "auditLog", entry.audit!.id), { ...entry.audit, actorUid: this.uid() });
    } catch (error) {
      if ((error as { code?: string }).code !== "permission-denied") throw error;
    }
  }
}
