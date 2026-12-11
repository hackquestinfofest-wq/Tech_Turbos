/** Firebase web config from env. Empty config means sample mode. */
export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const useEmulators = process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "true";

/**
 * Simulation (sample data, no sign-in, any role from Profile) is the default, even when
 * Firebase values are present. Set NEXT_PUBLIC_SAMPLE_MODE=false to use Firebase.
 */
export const sampleMode = process.env.NEXT_PUBLIC_SAMPLE_MODE !== "false";

export function isFirebaseConfigured() {
  return !sampleMode && Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
}
