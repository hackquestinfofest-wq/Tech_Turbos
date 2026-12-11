/**
 * Uplinks deliver outbox entries to the server. The sync engine does not care
 * which one is used. Phone-to-phone and village hub layers live in layers.ts.
 */
import type { OutboxEntry } from "../offline/outbox";
import type { FirebaseHandles } from "../firebase/client";
import type { ConflictRecord } from "../types";
import { roadPatch } from "../data/actions";
import { conflictRecord, isLate, roadIdOf } from "./conflict";

/** True when a copy of this entry also travelled by another route. */
export function wasCarried(entry: OutboxEntry) {
  return (entry.via !== undefined && entry.via !== "app") || entry.exportedAt !== undefined;
}

export type SendResult = "ok" | "conflict";

export interface Uplink {
  name: string;
  send(entry: OutboxEntry): Promise<SendResult>;
}

/**
 * Sample mode: no server. Succeeds whenever the browser is online, and checks
 * late changes against the road's check time on this phone, like the server.
 */
export class DemoUplink implements Uplink {
  name = "demo";
  constructor(
    private delayMs = 400,
    private serverVerifiedAt: (roadId: string) => number | null = () => null,
    private onConflict: (record: ConflictRecord) => void = () => {},
  ) {}
  async send(entry: OutboxEntry): Promise<SendResult> {
    await new Promise((r) => setTimeout(r, this.delayMs));
    if (typeof navigator !== "undefined" && !navigator.onLine) throw new Error("offline");
    const roadId = roadIdOf(entry);
    const verifiedAt = roadId ? this.serverVerifiedAt(roadId) : null;
    if (verifiedAt !== null && isLate(entry, verifiedAt)) {
      this.onConflict(conflictRecord(entry, verifiedAt, null));
      return "conflict";
    }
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

    const roadId = roadIdOf(entry);
    if (roadId) {
      // A status change and, for a volunteer check, the check itself are written
      // together. A change older than the road's latest check is not applied: it
      // is kept as a conflict record for review (and the check is still stored).
      const roadRef = fs.doc(db, "roads", roadId);
      return fs.runTransaction(db, async (tx) => {
        const road = await tx.get(roadRef);
        const serverVerifiedAt = road.data()?.verifiedAt as number | undefined;
        if (entry.kind === "verification") tx.set(ref, { ...entry.payload, ...meta, volunteerUid: this.uid() });
        if (road.exists() && isLate(entry, serverVerifiedAt)) {
          tx.set(fs.doc(db, "conflicts", entry.id), conflictRecord(entry, serverVerifiedAt!, this.uid()));
          return "conflict";
        }
        if (entry.kind === "verification") {
          const p = entry.payload as { outcome: "open" | "blocked"; at: number };
          tx.update(roadRef, roadPatch(p.outcome, p.at, this.uid() ?? ""));
        } else {
          tx.set(roadRef, entry.payload, { merge: true });
        }
        return "ok";
      });
    }
    if (entry.kind === "verification") {
      // "Unable to check": recorded only.
      await fs.setDoc(ref, { ...entry.payload, ...meta, volunteerUid: this.uid() });
      return "ok";
    }
    if (entry.kind === "report" || entry.kind === "routeCheck") {
      try {
        await fs.setDoc(ref, { ...entry.payload, ...meta, reporterUid: this.uid() });
      } catch (error) {
        // A report that was also carried by another phone (courier file) may
        // already be on the server under that person's name. Rewriting it is
        // refused by the rules, which means it has arrived.
        if (!(wasCarried(entry) && (error as { code?: string }).code === "permission-denied")) throw error;
      }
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
