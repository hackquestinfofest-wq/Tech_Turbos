"use client";
import { CircleCheck, CircleX, Merge, TriangleAlert, UserPlus } from "@/components/icons";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { SelectField } from "@/components/admin/Field";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { StatusPill } from "@/components/common/StatusPill";
import { Button } from "@/components/ui/button";
import { useRelativeTime } from "@/hooks/useRelativeTime";
import type { RoadQueueItem } from "@/lib/admin";
import { assignVolunteer, dismissReport, mergeDuplicates, setRoadStatus } from "@/lib/data/admin-actions";
import { useAppState } from "@/lib/data/store";
import type { Report } from "@/lib/types";

/** One road and its reports. Every action is one tap (destructive ones confirm). */
export function ReportGroupCard({ group, onDone }: { group: RoadQueueItem; onDone: (message: string) => void }) {
  const t = useTranslations();
  const ago = useRelativeTime();
  const volunteers = useAppState((s) => s.snapshot.volunteers);
  const { road, derived, reports, trust, conflict, duplicates } = group;
  const available = volunteers.filter((v) => v.active && v.villageIds.includes(road.villageId) && (v.role ?? "volunteer") === "volunteer");
  const [assignee, setAssignee] = useState(available[0]?.uid ?? "");
  const [toDismiss, setToDismiss] = useState<Report | null>(null);
  const name = (uid?: string) => volunteers.find((v) => v.uid === uid)?.name ?? uid;

  async function mark(status: "open" | "blocked") {
    await setRoadStatus(road.id, status);
    onDone(t("admin.markedDone", { road: road.name, status: t(`status.${status}`) }));
  }
  async function assign() {
    if (!assignee) return;
    await assignVolunteer(reports.map((r) => r.id), assignee);
    onDone(t("admin.assigned", { name: name(assignee) ?? "" }));
  }
  async function merge() {
    const keep = reports.find((r) => !duplicates.includes(r))!;
    await mergeDuplicates(keep.id, duplicates.map((r) => r.id));
    onDone(t("admin.mergedDone", { count: duplicates.length }));
  }

  return (
    <article aria-labelledby={`g-${road.id}`} className="card flex flex-col gap-4 p-5" data-testid="report-group">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id={`g-${road.id}`} className="text-xl font-semibold">{road.name}</h2>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-base text-ink-muted">
            <span>{t("admin.trust", { score: trust })}</span>
            {conflict && (
              <span className="inline-flex items-center gap-1 font-semibold text-ink">
                <TriangleAlert aria-hidden className="size-5 text-status-unverified" />
                {t("admin.conflict")}
              </span>
            )}
          </p>
        </div>
        <StatusPill status={derived.status} />
      </header>

      {reports.length > 0 ? (
        <ul className="flex flex-col divide-y divide-line rounded-2xl border border-line">
          {reports.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <div className="flex min-w-0 flex-col">
                <span className="text-base text-ink">
                  <span className="font-semibold">{t(`status.${r.status}`)}</span> · {ago(r.clientTimestamp)}
                </span>
                <span className="text-base text-ink-muted">
                  {t(`admin.reporter.${r.reporterRole}`)} · {t(`admin.source.${r.source}`)}
                  {r.assignedTo ? ` · ${t("admin.assigned", { name: name(r.assignedTo) ?? "" })}` : ""}
                </span>
                {r.condition && <span className="text-base font-medium text-ink">{t(`report.condition.${r.condition}`)}</span>}
                {r.note && <span className="text-base text-ink">“{r.note}”</span>}
              </div>
              <Button size="sm" variant="ghost" onClick={() => setToDismiss(r)}>{t("admin.dismiss")}</Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-base text-ink-muted">{t("admin.noNewReports")}</p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => mark("open")} className="h-auto max-w-full shrink bg-status-open py-2 whitespace-normal hover:bg-status-open">
          <CircleCheck aria-hidden className="size-5" />
          {t("admin.markVerified")}
        </Button>
        <Button variant="destructive" className="h-auto max-w-full shrink py-2 whitespace-normal" onClick={() => mark("blocked")}>
          <CircleX aria-hidden className="size-5" />
          {t("admin.markBlocked")}
        </Button>
        {duplicates.length > 0 && (
          <Button variant="outline" className="h-auto max-w-full shrink py-2 whitespace-normal" onClick={merge}>
            <Merge aria-hidden className="size-5" />
            {t("admin.merge")}
          </Button>
        )}
      </div>

      {available.length > 0 && reports.length > 0 && (
        <div className="flex flex-wrap items-end gap-2">
          <SelectField id={`as-${road.id}`} label={t("admin.assign")} value={assignee} onChange={setAssignee} options={available.map((v) => ({ value: v.uid, label: v.name }))} className="min-w-48 flex-1 sm:max-w-xs" />
          <Button variant="secondary" className="h-auto max-w-full shrink py-2 whitespace-normal" onClick={assign}>
            <UserPlus aria-hidden className="size-5" />
            {t("admin.assignShort")}
          </Button>
        </div>
      )}

      <ConfirmDialog
        open={toDismiss !== null}
        onOpenChange={(o) => !o && setToDismiss(null)}
        sentence={t("admin.dismissConfirm")}
        onConfirm={async () => {
          if (!toDismiss) return;
          await dismissReport(toDismiss.id);
          onDone(t("admin.dismissedDone"));
        }}
      />
    </article>
  );
}
