/**
 * Error monitor. Sends errors to Sentry when NEXT_PUBLIC_SENTRY_DSN is set;
 * otherwise logs to the console in development only. Never shown to users.
 */
type Sentry = typeof import("@sentry/browser");

let sentry: Promise<Sentry | null> | null = null;

function getSentry() {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (!dsn || typeof window === "undefined") return Promise.resolve(null);
  if (!sentry) {
    sentry = import("@sentry/browser")
      .then((s) => {
        s.init({ dsn, tracesSampleRate: 0 });
        return s;
      })
      .catch(() => null);
  }
  return sentry;
}

export function logError(error: unknown, context: Record<string, unknown> = {}) {
  if (process.env.NODE_ENV === "development") console.error("[saarthilink]", error, context);
  void getSentry().then((s) => s?.captureException(error, { extra: context }));
}
