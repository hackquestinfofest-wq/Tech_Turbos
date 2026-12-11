/**
 * The checked data the assistant's tools read: villages, roads, recent
 * reports, approved facilities and alternate routes. Loaded with the Admin
 * SDK and kept for a minute so a burst of questions costs one read.
 */
import type { Firestore } from "firebase-admin/firestore";
import type { AlternateRoute, Facility, Report, Road, Village } from "../../../src/lib/types";

export interface Dataset {
  villages: Village[];
  roads: Road[];
  reports: Report[];
  facilities: Facility[];
  routes: AlternateRoute[];
}

/** Reports older than this no longer affect a road's status (3-hour half-life). */
const REPORT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const CACHE_MS = 60 * 1000;

let cached: { at: number; data: Dataset } | null = null;

export async function loadDataset(db: Firestore, now = Date.now()): Promise<Dataset> {
  if (cached && now - cached.at < CACHE_MS) return cached.data;
  const all = async <T>(name: string) =>
    (await db.collection(name).get()).docs.map((d) => ({ id: d.id, ...d.data() }) as T);
  const [villages, roads, facilities, routes, reports] = await Promise.all([
    all<Village>("villages"),
    all<Road>("roads"),
    all<Facility>("facilities"),
    all<AlternateRoute>("routes"),
    db
      .collection("reports")
      .where("clientTimestamp", ">=", now - REPORT_WINDOW_MS)
      .get()
      .then((s) => s.docs.map((d) => ({ id: d.id, ...d.data() }) as Report)),
  ]);
  const data = { villages, roads, reports, facilities: facilities.filter((f) => f.approved), routes };
  cached = { at: now, data };
  return data;
}
