"use client";
import { useLocale } from "next-intl";
import { useEffect } from "react";
import { getFirebase } from "@/lib/firebase/client";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { getState, hydrate, updateSnapshot } from "@/lib/data/store";
import { logError } from "@/lib/monitor";
import { fetchGoaPlaces, withGoaPlaces } from "@/lib/data/goa-places";
import { locate, readoptVillage } from "@/lib/location";
import { getSession } from "@/lib/session";
import { startSync } from "@/lib/sync/engine";
import { DemoUplink, FirestoreUplink } from "@/lib/sync/uplink";

let started = false;

/** One-time start-up: load data from the phone, start syncing, register the service worker. */
export function AppBootstrap() {
  const locale = useLocale();

  useEffect(() => {
    try {
      localStorage.setItem("sl-locale", locale);
    } catch {
      /* ignore */
    }
  }, [locale]);

  useEffect(() => {
    if (started) return;
    started = true;
    const demo = !isFirebaseConfigured();
    void (async () => {
      try {
        await hydrate({ demo });
        // All Goa villages, clinics and schools; then the device's GPS picks "my village".
        locate();
        const goa = await fetchGoaPlaces();
        if (goa) {
          updateSnapshot((s) => withGoaPlaces(s, goa));
          readoptVillage();
        }
        const fb = getFirebase();
        if (fb) {
          const [{ startAuth }, { startLiveData }] = await Promise.all([
            import("@/lib/firebase/auth"),
            import("@/lib/firebase/live"),
          ]);
          await startAuth();
          startSync(new FirestoreUplink(fb, () => getSession().uid));
          startLiveData();
        } else {
          startSync(
            new DemoUplink(
              400,
              (roadId) => getState().snapshot.roads.find((r) => r.id === roadId)?.verifiedAt ?? null,
              (record) => updateSnapshot((s) => ({ ...s, conflicts: [record, ...s.conflicts.filter((c) => c.id !== record.id)] })),
            ),
          );
        }
      } catch (error) {
        logError(error, { where: "bootstrap" });
      }
    })();

    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch((error) => logError(error, { where: "sw" }));
    }
  }, []);

  return null;
}
