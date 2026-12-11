"use client";
import { Bell, CircleCheck, CircleHelp, CircleX, Inbox, Users } from "@/components/icons";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { DASHBOARD_ROLES, StaffGate } from "@/components/admin/StaffGate";
import { StatTile } from "@/components/admin/StatTile";
import { useScope } from "@/components/admin/useScope";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusPill } from "@/components/common/StatusPill";
import { LazyRoadMap } from "@/components/map/LazyRoadMap";
import { useNow, useRelativeTime } from "@/hooks/useRelativeTime";
import { useRoadStatuses } from "@/hooks/useRoadStatuses";
import { Link } from "@/i18n/navigation";
import { dashboardCounts, roadQueue, servicesCutBy } from "@/lib/admin";
import { useAppState } from "@/lib/data/store";
import { isAdmin, useSession } from "@/lib/session";

export function DashboardScreen() {
  return (
    <StaffGate roles={DASHBOARD_ROLES}>
      <DashboardBody />
    </StaffGate>
  );
}

/** Counts across the top; map on the left and the queue on the right from 1024px. */
function DashboardBody() {
  const t = useTranslations();
  const ago = useRelativeTime();
  const snapshot = useAppState((s) => s.snapshot);
  const statuses = useRoadStatuses();
  const scope = useScope();
  const { role } = useSession();
  const now = useNow();
  const counts = dashboardCounts(snapshot, statuses, scope.ids, now);
  const queue = useMemo(() => roadQueue(snapshot, statuses, scope.ids, now).slice(0, 5), [snapshot, statuses, scope.ids, now]);
  const roads = snapshot.roads.filter((r) => scope.has(r.villageId));
  const center = scope.villages[0]?.center;

  const tiles = [
    { label: t("admin.villagesOpen"), value: counts.villagesOpen, icon: CircleCheck, tone: "open" as const },
    { label: t("admin.villagesBlocked"), value: counts.villagesBlocked, icon: CircleX, tone: "blocked" as const },
    { label: t("admin.villagesUnverified"), value: counts.villagesUnverified, icon: CircleHelp, tone: "unverified" as const },
    { label: t("admin.activeAlerts"), value: counts.activeAlerts, icon: Bell, tone: "brand" as const },
    { label: t("admin.reports24h"), value: counts.reports24h, icon: Inbox, tone: "brand" as const },
    { label: t("admin.volunteersOnline"), value: counts.volunteersOnline, icon: Users, tone: "brand" as const },
  ];

  return (
    <>
      <PageHeader title={t("admin.dashboard")} />
      <section aria-label={t("admin.summary")} className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3">
        {tiles.map((tile) => (
          <StatTile key={tile.label} {...tile} />
        ))}
      </section>

      <div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
        <section aria-label={t("nav.liveMap")} className="card h-[55dvh] min-h-80 p-0 lg:h-auto lg:min-h-[28rem]">
          {center && <LazyRoadMap center={center} zoom={13} roads={roads} statusOf={(id) => statuses.get(id)?.status ?? "unverified"} label={t("nav.liveMap")} />}
        </section>

        <section aria-labelledby="queue-title" className="card flex flex-col gap-2 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-2 pt-2">
            <h2 id="queue-title" className="text-xl font-semibold">{t("admin.needsAttention")}</h2>
            {isAdmin(role) && (
              <Link href="/admin/reports" className="rounded-full px-3 py-2 text-base font-semibold text-brand hover:bg-active">{t("admin.openQueue")}</Link>
            )}
          </div>
          {queue.length === 0 ? (
            <p className="px-2 pb-2 text-base text-ink-muted">{t("empty.noQueue")}</p>
          ) : (
            <ul className="flex flex-col">
              {queue.map(({ road, derived, reports }) => {
                const cut = servicesCutBy(road, snapshot.facilities);
                return (
                  <li key={road.id} className="flex flex-col gap-1 rounded-2xl px-3 py-3 hover:bg-state-hover">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-ink">{road.name}</span>
                      <StatusPill status={derived.status} />
                    </div>
                    <span className="text-base text-ink-muted">
                      {t("volunteer.reports", { count: reports.length })}
                      {derived.lastCheckedAt ? ` · ${t("time.lastChecked", { time: ago(derived.lastCheckedAt) })}` : ""}
                    </span>
                    {cut.length > 0 && derived.status !== "open" && (
                      <span className="text-base text-ink">{t("services.affected")} {cut.map((f) => f.name).join(", ")}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
