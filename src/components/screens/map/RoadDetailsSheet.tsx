"use client";
import { useTranslations } from "next-intl";
import { BottomSheet } from "@/components/common/BottomSheet";
import { StatusPill } from "@/components/common/StatusPill";
import { Button } from "@/components/ui/button";
import { useRelativeTime } from "@/hooks/useRelativeTime";
import { useRoadStatuses } from "@/hooks/useRoadStatuses";
import { Link } from "@/i18n/navigation";
import { useAppState } from "@/lib/data/store";
import type { Road } from "@/lib/types";

/** Tap a road: status, last checked time and the services it cuts off. */
export function RoadDetailsSheet({ road, onClose }: { road: Road | null; onClose: () => void }) {
  const t = useTranslations();
  const ago = useRelativeTime();
  const statuses = useRoadStatuses();
  const facilities = useAppState((s) => s.snapshot.facilities);
  const derived = road ? statuses.get(road.id) : undefined;
  const services = road ? facilities.filter((f) => road.serviceIds.includes(f.id) && f.approved) : [];
  const cut = derived?.status !== "open";

  return (
    <BottomSheet open={Boolean(road)} onOpenChange={(o) => !o && onClose()} title={road?.name ?? t("map.roadDetails")}>
      {road && derived && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <StatusPill status={derived.status} size="lg" />
            <span className="text-base text-ink-muted">
              {derived.lastCheckedAt ? t("time.lastChecked", { time: ago(derived.lastCheckedAt) }) : t("time.neverChecked")}
            </span>
          </div>
          <p className="text-base text-ink">{t(`status.${derived.status}Hint`)}</p>
          <div>
            <h3 className="mb-2 text-base font-medium text-ink">{cut ? t("services.affected") : t("services.noneAffected")}</h3>
            {cut && (
              <ul className="flex flex-wrap gap-2">
                {services.map((f) => (
                  <li key={f.id} className="flex h-8 items-center rounded-lg border border-outline-variant px-3 text-base text-ink">
                    {t(`services.${f.type}`)} · {f.name}
                  </li>
                ))}
              </ul>
            )}
          </div>
          {derived.lateReports.slice(-2).map((r) => (
            <p key={r.id} className="text-base text-ink-muted">
              {t("time.lateReport", { time: ago(r.clientTimestamp) })} · {t(`report.${r.status}`)}
            </p>
          ))}
          <div className="flex flex-wrap gap-3">
            {derived.status !== "open" && (
              <Button asChild>
                <Link href="/routes">{t("home.showAlternates")}</Link>
              </Button>
            )}
            <Button asChild variant="outline">
              <Link href={`/report?road=${road.id}`}>{t("home.reportRoad")}</Link>
            </Button>
          </div>
        </>
      )}
    </BottomSheet>
  );
}
