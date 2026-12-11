type T = (key: string, values?: Record<string, string | number>) => string;

/** "just now", "5 minutes ago", "2 hours ago" from the sim namespace. */
export function relative(t: T, at: number, now = Date.now()): string {
  const m = Math.max(0, Math.round((now - at) / 60000));
  if (m < 1) return t("justNow");
  if (m < 60) return t("minutesAgo", { n: m });
  const h = Math.round(m / 60);
  if (h < 48) return t("hoursAgo", { n: h });
  return t("daysAgo", { n: Math.round(h / 24) });
}

export const clock = (at: number) => new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
