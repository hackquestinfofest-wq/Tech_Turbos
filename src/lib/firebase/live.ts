/**
 * Live data from Firestore into the local snapshot. Firestore's offline cache
 * answers these listeners first, so the app works without signal.
 */
import type { Snapshot } from "../data/seed";
import { updateSnapshot } from "../data/store";
import { logError } from "../monitor";
import { getSession } from "../session";
import { getFirebase } from "./client";

const COLLECTIONS: (keyof Snapshot)[] = ["villages", "roads", "facilities", "alerts", "routes"];
const STAFF_COLLECTIONS: (keyof Snapshot)[] = ["reports", "verifications", "audit", "volunteers", "alertRules", "notificationLog", "conflicts"];
const NAMES: Partial<Record<keyof Snapshot, string>> = { audit: "auditLog" };

export async function startLiveData() {
  const fb = getFirebase();
  if (!fb) return;
  const { db } = await fb;
  const fs = await import("firebase/firestore");
  const staff = getSession().role !== "resident";
  for (const key of staff ? [...COLLECTIONS, ...STAFF_COLLECTIONS] : COLLECTIONS) {
    fs.onSnapshot(
      fs.collection(db, NAMES[key] ?? key),
      (snap) => {
        const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        updateSnapshot((s) => {
          if (key !== "reports") return { ...s, [key]: docs };
          // Keep reports from this phone that have not reached the server yet.
          const ids = new Set(docs.map((d) => d.id));
          const unsent = s.reports.filter((r) => !ids.has(r.id) && r.syncStatus !== "synced");
          return { ...s, reports: [...unsent, ...(docs as Snapshot["reports"])] };
        });
      },
      (error) => logError(error, { where: "live", collection: key }),
    );
  }
}
