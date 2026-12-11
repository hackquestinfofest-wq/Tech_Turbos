"use client";
import { Check, Clock, Smartphone, TriangleAlert } from "@/components/icons";
import { useTranslations } from "next-intl";
import type { SyncStatus } from "@/lib/types";

const ICON = { saved: Smartphone, queued: Clock, synced: Check, conflict: TriangleAlert };

/** Where a report is: on the phone, waiting, sent, or needing a check. */
export function SyncBadge({ status }: { status: SyncStatus }) {
  const t = useTranslations("sync");
  const Icon = ICON[status];
  return (
    <span data-sync={status} className="inline-flex items-center gap-1.5 h-8 rounded-lg border border-outline-variant bg-background px-2.5 text-base text-ink">
      <Icon aria-hidden className="size-4" />
      {t(status)}
    </span>
  );
}
