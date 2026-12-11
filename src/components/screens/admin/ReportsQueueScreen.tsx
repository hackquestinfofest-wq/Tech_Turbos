"use client";
import { Inbox } from "@/components/icons";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { SelectField } from "@/components/admin/Field";
import { ADMINS, StaffGate } from "@/components/admin/StaffGate";
import { useScope, useVillageOptions } from "@/components/admin/useScope";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { ShowMoreList } from "@/components/common/ShowMoreList";
import { useNow } from "@/hooks/useRelativeTime";
import { useRoadStatuses } from "@/hooks/useRoadStatuses";
import { roadQueue } from "@/lib/admin";
import { useAppState } from "@/lib/data/store";
import { LateChanges } from "./LateChanges";
import { PendingOpens } from "./PendingOpens";
import { ReportGroupCard } from "./ReportGroupCard";

export function ReportsQueueScreen() {
  return (
    <StaffGate roles={ADMINS}>
      <ReportsQueueBody />
    </StaffGate>
  );
}

/** Incoming reports grouped by road, with trust score and conflict flags. */
function ReportsQueueBody() {
  const t = useTranslations();
  const snapshot = useAppState((s) => s.snapshot);
  const statuses = useRoadStatuses();
  const scope = useScope();
  const now = useNow();
  const options = useVillageOptions(t("common.all"));
  const [village, setVillage] = useState("all");
  const [message, setMessage] = useState("");

  const groups = useMemo(
    () => roadQueue(snapshot, statuses, village === "all" ? scope.ids : [village], now).filter((g) => g.reports.length > 0 || g.priority > 0),
    [snapshot, statuses, scope.ids, village, now],
  );

  return (
    <>
      <PageHeader title={t("nav.reportsQueue")} />
      {options.length > 2 && (
        <SelectField id="q-village" label={t("admin.filterVillage")} value={village} onChange={setVillage} options={options} className="sm:max-w-xs" />
      )}
      <p role="status" aria-live="polite" className={message ? "rounded-full border border-line bg-background px-5 py-3 text-base font-medium text-ink" : "sr-only"}>
        {message}
      </p>
      {groups.length === 0 ? (
        <EmptyState icon={Inbox} message={t("admin.queueEmpty")} />
      ) : (
        <ShowMoreList
          label={t("nav.reportsQueue")}
          items={groups}
          getKey={(g) => g.road.id}
          limit={3}
          render={(group) => <ReportGroupCard group={group} onDone={setMessage} />}
        />
      )}
      <PendingOpens villageIds={village === "all" ? scope.ids : [village]} />
      <LateChanges villageIds={village === "all" ? scope.ids : [village]} />
    </>
  );
}
