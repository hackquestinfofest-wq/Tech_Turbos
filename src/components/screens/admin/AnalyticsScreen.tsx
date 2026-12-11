"use client";
import { Download, Timer } from "@/components/icons";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { ADMINS, StaffGate } from "@/components/admin/StaffGate";
import { StatTile } from "@/components/admin/StatTile";
import { useScope } from "@/components/admin/useScope";
import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { averageMinutesToVerify, mostBlockedRoads, reportsCsv, resolvedPerVillage } from "@/lib/admin";
import type { Snapshot } from "@/lib/data/seed";
import { useAppState } from "@/lib/data/store";

export function AnalyticsScreen() {
  return (
    <StaffGate roles={ADMINS}>
      <AnalyticsBody />
    </StaffGate>
  );
}

/** Keeps only the villages this admin works in. */
function scoped(s: Snapshot, has: (id: string) => boolean): Snapshot {
  return {
    ...s,
    villages: s.villages.filter((v) => has(v.id)),
    roads: s.roads.filter((r) => has(r.villageId)),
    reports: s.reports.filter((r) => has(r.villageId)),
    verifications: s.verifications.filter((v) => has(v.villageId)),
    audit: s.audit.filter((a) => has(a.villageId)),
  };
}

function download(csv: string) {
  const url = URL.createObjectURL(new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `saarthilink-reports-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function AnalyticsBody() {
  const t = useTranslations();
  const snapshot = useAppState((s) => s.snapshot);
  const scope = useScope();
  const data = useMemo(() => scoped(snapshot, scope.has), [snapshot, scope]);
  const avg = averageMinutesToVerify(data);
  // Only villages with reports: most of the Goa villages have none yet.
  const perVillage = resolvedPerVillage(data).filter((v) => v.total > 0);
  const blocked = mostBlockedRoads(data);
  const maxBlocked = Math.max(1, ...blocked.map((b) => b.count));

  return (
    <>
      <PageHeader
        title={t("nav.analytics")}
        action={
          <Button variant="outline" onClick={() => download(reportsCsv(data))}>
            <Download aria-hidden className="size-5" />
            {t("admin.exportCsv")}
          </Button>
        }
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <section aria-labelledby="resolved-title" className="card flex flex-col gap-4 p-5">
          <StatTile icon={Timer} label={t("admin.timeToVerify")} value={avg === null ? "–" : t("admin.minutes", { count: avg })} />
          <h2 id="resolved-title" className="text-xl font-semibold">{t("admin.resolvedPerVillage")}</h2>
          <ul className="flex flex-col gap-3">
            {perVillage.map((v) => (
              <li key={v.villageId} className="flex flex-col gap-1">
                <span className="flex justify-between gap-2 text-base text-ink">
                  <span>{v.name}</span>
                  <span className="font-semibold">{t("admin.resolvedOf", { resolved: v.resolved, total: v.total })}</span>
                </span>
                <span className="h-2.5 overflow-hidden rounded-full bg-surface" aria-hidden>
                  <span className="block h-full rounded-full bg-brand" style={{ width: `${v.total ? (v.resolved / v.total) * 100 : 0}%` }} />
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="blocked-title" className="card flex flex-col gap-4 p-5">
          <h2 id="blocked-title" className="text-xl font-semibold">{t("admin.mostBlocked")}</h2>
          {blocked.length === 0 ? (
            <p className="text-base text-ink-muted">{t("admin.noBlockedYet")}</p>
          ) : (
            <ol className="flex flex-col gap-3">
              {blocked.map(({ road, count }) => (
                <li key={road.id} className="flex flex-col gap-1">
                  <span className="flex justify-between gap-2 text-base text-ink">
                    <span>{road.name}</span>
                    <span className="font-semibold">{t("admin.timesBlocked", { count })}</span>
                  </span>
                  <span className="h-2.5 overflow-hidden rounded-full bg-surface" aria-hidden>
                    <span className="block h-full rounded-full bg-status-blocked" style={{ width: `${(count / maxBlocked) * 100}%` }} />
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </>
  );
}
