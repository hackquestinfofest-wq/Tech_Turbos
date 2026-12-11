import { readFileSync } from "node:fs";
import path from "node:path";
import { initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setDoc, type Firestore } from "firebase/firestore";

export const PROJECT_ID = "demo-saarthilink";

export async function createEnv(): Promise<RulesTestEnvironment> {
  const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST ?? "127.0.0.1:8080").split(":");
  return initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules: readFileSync(path.resolve(__dirname, "../../firestore.rules"), "utf8"), host, port: Number(port) },
  });
}

type Claims = { role?: string; villages?: string[] };

/** Signed-in contexts for each role. Everyone works in Shelwadi unless stated. */
export function as(env: RulesTestEnvironment) {
  const user = (uid: string, claims: Claims = {}) => env.authenticatedContext(uid, claims).firestore() as unknown as Firestore;
  return {
    anon: () => env.unauthenticatedContext().firestore() as unknown as Firestore,
    resident: (uid = "res-1") => user(uid),
    volunteer: (uid = "vol-1", villages = ["shelwadi"]) => user(uid, { role: "volunteer", villages }),
    villageAdmin: (uid = "adm-1", villages = ["shelwadi"]) => user(uid, { role: "village_admin", villages }),
    superAdmin: (uid = "sup-1") => user(uid, { role: "super_admin", villages: [] }),
    viewer: (uid = "view-1", villages = ["shelwadi"]) => user(uid, { role: "viewer", villages }),
  };
}

/** Writes documents with rules turned off. */
export async function seed(env: RulesTestEnvironment, docs: Record<string, Record<string, unknown>>) {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore() as unknown as Firestore;
    for (const [p, data] of Object.entries(docs)) await setDoc(doc(db, p), data);
  });
}

export const road = (villageId = "shelwadi") => ({
  villageId,
  name: "Shelwadi–Shel main road",
  shortCode: "SHEL",
  verifiedStatus: "open",
  verifiedAt: 1_000,
  verifiedBy: "vol-0",
  serviceIds: [],
});

export const report = (uid: string, extra: Record<string, unknown> = {}) => ({
  roadId: "r-shel",
  villageId: "shelwadi",
  status: "blocked",
  clientTimestamp: 2_000,
  deviceId: "dev-1",
  source: "app",
  reporterRole: "unverified",
  reporterUid: uid,
  ...extra,
});
