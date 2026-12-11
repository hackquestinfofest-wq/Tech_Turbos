"use client";
import { ClipboardCheck } from "@/components/icons";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { StaffGate, VERIFIERS } from "@/components/admin/StaffGate";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { ShowMoreList } from "@/components/common/ShowMoreList";
import { useNow } from "@/hooks/useRelativeTime";
import { useRoadStatuses } from "@/hooks/useRoadStatuses";
import { roadQueue } from "@/lib/admin";
import { useAppState } from "@/lib/data/store";
import { useSession } from "@/lib/session";
import { VerifyCard } from "./VerifyCard";

/** Roads to check, most urgent first: services cut off, then time waiting. */
export function VerifyScreen() {
  return (
    <StaffGate roles={VERIFIERS}>
      <VerifyBody />
    </StaffGate>
  );
}

function VerifyBody() {
  const t = useTranslations();
  const snapshot = useAppState((s) => s.snapshot);
  const statuses = useRoadStatuses();
  const { role, villages } = useSession();
  const now = useNow();
  // "Unable to check" moves a road to the end of this session's list.
  const [skipped, setSkipped] = useState<string[]>([]);
  const [saved, setSaved] = useState<"checked" | "approval" | "skipped" | null>(null);

  const queue = useMemo(() => {
    const scope = role === "super_admin" ? "all" : villages;
    const items = roadQueue(snapshot, statuses, scope, now).filter((i) => i.priority > 0);
    return [...items.filter((i) => !skipped.includes(i.road.id)), ...items.filter((i) => skipped.includes(i.road.id))];
  }, [snapshot, statuses, role, villages, now, skipped]);

  return (
    <>
      <PageHeader title={t("volunteer.title")} />
      <p role="status" aria-live="polite" className={saved ? "rounded-full border border-line bg-background px-5 py-3 text-base font-medium text-ink" : "sr-only"}>
        {saved ? t(saved === "checked" ? "volunteer.saved" : saved === "approval" ? "volunteer.sentForApproval" : "volunteer.skipped") : ""}
      </p>
      {queue.length === 0 ? (
        <EmptyState icon={ClipboardCheck} message={t("empty.noQueue")} />
      ) : (
        <ShowMoreList
          label={t("volunteer.title")}
          items={queue}
          getKey={(i) => i.road.id}
          limit={3}
          render={(item) => (
            <VerifyCard
              item={item}
              onAnswered={(outcome) => {
                setSaved(outcome === "unable" ? "skipped" : outcome === "open" ? "approval" : "checked");
                if (outcome === "unable") setSkipped((s) => [...s, item.road.id]);
              }}
            />
          )}
        />
      )}
    </>
  );
}
