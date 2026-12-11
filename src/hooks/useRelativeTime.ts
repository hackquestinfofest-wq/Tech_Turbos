"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { relativeTime } from "@/lib/format";

/** Re-renders every minute so "5 minutes ago" stays true. */
export function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export function useRelativeTime() {
  const t = useTranslations("time");
  const now = useNow();
  return (at: number) => {
    const r = relativeTime(at, now);
    return t(r.key, { count: r.count });
  };
}
