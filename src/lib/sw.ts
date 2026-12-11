/**
 * Register the offline service worker, except inside the Android app: there every file is
 * already on the phone, and the worker's fetches bypass the app's page routing (white screen).
 */
export function registerServiceWorker(onError?: (error: unknown) => void): void {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  if (process.env.NODE_ENV !== "production") return;
  const inApp = location.protocol === "https:" && location.hostname === "localhost";
  if (inApp) {
    navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())).catch(() => undefined);
    return;
  }
  navigator.serviceWorker.register("/sw.js").catch((error) => onError?.(error));
}
