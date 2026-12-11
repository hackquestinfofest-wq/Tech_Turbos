/** IndexedDB on the phone: the latest snapshot, the outbox and small settings. */
import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Snapshot } from "../data/seed";
import type { OutboxEntry } from "./outbox";

interface SaarthiDB extends DBSchema {
  snapshot: { key: string; value: Snapshot };
  outbox: { key: string; value: OutboxEntry; indexes: { bySync: string } };
  kv: { key: string; value: unknown };
}

let dbPromise: Promise<IDBPDatabase<SaarthiDB>> | null = null;

export function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<SaarthiDB>("saarthilink", 1, {
      upgrade(db) {
        db.createObjectStore("snapshot");
        const outbox = db.createObjectStore("outbox", { keyPath: "id" });
        outbox.createIndex("bySync", "syncStatus");
        db.createObjectStore("kv");
      },
    });
  }
  return dbPromise;
}

/** For tests: forget the open connection. */
export function resetDbForTests() {
  dbPromise = null;
}

export async function kvGet<T>(key: string): Promise<T | undefined> {
  return (await (await getDb()).get("kv", key)) as T | undefined;
}

export async function kvSet(key: string, value: unknown) {
  await (await getDb()).put("kv", value, key);
}
