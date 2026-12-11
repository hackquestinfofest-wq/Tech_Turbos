"use client";
import { CircleCheck } from "@/components/icons";
import { useTranslations } from "next-intl";
import { ShowMoreList } from "@/components/common/ShowMoreList";
import { SyncBadge } from "@/components/common/SyncBadge";
import { Button } from "@/components/ui/button";
import { useRelativeTime } from "@/hooks/useRelativeTime";
import { useAppState } from "@/lib/data/store";
import { getDeviceId } from "@/lib/device";

/** Thank-you message and this phone's reports with their live sync state. */
export function ReportSuccess({ reportId, onAnother }: { reportId: string; onAnother: () => void }) {
  const t = useTranslations();
  const ago = useRelativeTime();
  const { reports, roads } = useAppState((s) => s.snapshot);
  const mine = reports.filter((r) => r.deviceId === getDeviceId());
  const latest = mine.find((r) => r.id === reportId);
  const roadName = (id: string) => roads.find((r) => r.id === id)?.name ?? id;

  return (
    <>
      <section role="status" className="flex flex-col items-start gap-4 rounded-3xl bg-background p-6">
        <CircleCheck aria-hidden className="size-12 text-status-open" />
        <h1 className="text-[1.75rem] leading-tight text-ink">{t("report.success")}</h1>
        {latest && <SyncBadge status={latest.syncStatus} />}
        <Button onClick={onAnother}>{t("report.reportAnother")}</Button>
      </section>
      <section aria-labelledby="mine-title" className="flex flex-col gap-2 rounded-3xl bg-background p-5">
        <h2 id="mine-title" className="text-lg font-medium text-ink">{t("report.yourReports")}</h2>
        <ShowMoreList
          items={mine}
          getKey={(r) => r.id}
          render={(r) => (
            <div data-testid="my-report" className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span className="text-base text-ink">
                {roadName(r.roadId)} · {t(`report.${r.status}`)} · <span className="text-ink-muted">{ago(r.clientTimestamp)}</span>
              </span>
              <SyncBadge status={r.syncStatus} />
            </div>
          )}
        />
      </section>
    </>
  );
}
