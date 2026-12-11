/**
 * Lazily loaded Firebase SDK. Nothing is downloaded in sample mode, and the
 * SDK is fetched only after first paint to keep the 3G start fast.
 */
import type { FirebaseApp } from "firebase/app";
import type { Auth } from "firebase/auth";
import type { Firestore } from "firebase/firestore";
import { firebaseConfig, isFirebaseConfigured, useEmulators } from "./config";

export interface FirebaseHandles {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
}

let handles: Promise<FirebaseHandles> | null = null;

export function getFirebase(): Promise<FirebaseHandles> | null {
  if (!isFirebaseConfigured()) return null;
  if (!handles) {
    handles = (async () => {
      const [{ initializeApp }, authMod, fs] = await Promise.all([
        import("firebase/app"),
        import("firebase/auth"),
        import("firebase/firestore"),
      ]);
      const app = initializeApp(firebaseConfig);
      const auth = authMod.getAuth(app);
      // Firestore offline persistence: reads and writes work without signal.
      const db = fs.initializeFirestore(app, {
        ignoreUndefinedProperties: true,
        localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }),
      });
      if (useEmulators) {
        authMod.connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
        fs.connectFirestoreEmulator(db, "127.0.0.1", 8080);
      }
      return { app, auth, db };
    })();
  }
  return handles;
}
