/** Relative time for "Last checked 2 hours ago" style labels. */
export type RelativeTime =
  | { key: "justNow"; count: 0 }
  | { key: "minutesAgo" | "hoursAgo" | "daysAgo"; count: number };

export function relativeTime(at: number, now = Date.now()): RelativeTime {
  const mins = Math.max(0, Math.floor((now - at) / 60_000));
  if (mins < 1) return { key: "justNow", count: 0 };
  if (mins < 60) return { key: "minutesAgo", count: mins };
  const hours = Math.floor(mins / 60);
  if (hours < 24) return { key: "hoursAgo", count: hours };
  return { key: "daysAgo", count: Math.floor(hours / 24) };
}
