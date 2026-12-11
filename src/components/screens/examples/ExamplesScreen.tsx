"use client";
import { CloudOff } from "@/components/icons";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { BottomSheet } from "@/components/common/BottomSheet";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorMessage } from "@/components/common/ErrorMessage";
import { NetworkBanner, NetworkPill } from "@/components/common/NetworkBanner";
import { PageHeader } from "@/components/common/PageHeader";
import { RoadCard } from "@/components/common/RoadCard";
import { ShowMoreList } from "@/components/common/ShowMoreList";
import { StatusPill } from "@/components/common/StatusPill";
import { SyncBadge } from "@/components/common/SyncBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { createSeed } from "@/lib/data/seed";
import { deriveRoadStatus } from "@/lib/status";

const NOW = Date.now();
const seed = createSeed(NOW);

function Example({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-3xl bg-background p-5">
      <h2 className="font-mono text-base text-ink-muted">{name}</h2>
      <div className="flex flex-wrap items-start gap-3">{children}</div>
    </section>
  );
}

export function ExamplesScreen() {
  const t = useTranslations();
  const [sheet, setSheet] = useState(false);
  const [confirm, setConfirm] = useState(false);

  return (
    <>
      <PageHeader title={t("examples.title")} />
      <p className="text-base text-ink-muted">{t("examples.intro")}</p>

      <Example name="StatusPill">
        {(["open", "blocked", "unverified", "conflicting"] as const).map((s) => (
          <StatusPill key={s} status={s} />
        ))}
        <StatusPill status="blocked" size="lg" />
      </Example>

      <Example name="SyncBadge">
        {(["saved", "queued", "synced", "conflict"] as const).map((s) => (
          <SyncBadge key={s} status={s} />
        ))}
      </Example>

      <Example name="NetworkBanner / NetworkPill">
        <div className="flex w-full flex-col gap-2">
          {(["online", "offline", "sms"] as const).map((s) => (
            <NetworkBanner key={s} state={s} />
          ))}
        </div>
        {(["online", "offline", "sms"] as const).map((s) => (
          <span key={s} className="rounded-full bg-surface-container p-2">
            <NetworkPill state={s} />
          </span>
        ))}
      </Example>

      <Example name="RoadCard">
        <div className="grid w-full gap-3 md:grid-cols-2">
          {seed.roads.slice(0, 4).map((road) => (
            <RoadCard key={road.id} road={road} derived={deriveRoadStatus(road, seed.reports, NOW)} facilities={seed.facilities} onSelect={() => setSheet(true)} />
          ))}
        </div>
      </Example>

      <Example name="EmptyState">
        <div className="w-full rounded-3xl bg-surface p-2">
          <EmptyState message={t("empty.noIssues")} icon={CloudOff} action={<Button>{t("home.reportRoad")}</Button>} />
        </div>
      </Example>

      <Example name="ErrorMessage">
        <div className="flex w-full flex-col gap-2">
          <ErrorMessage kind="sendFailed" />
          <ErrorMessage kind="loadFailed" onRetry={() => {}} />
        </div>
      </Example>

      <Example name="ShowMoreList">
        <div className="w-full">
          <ShowMoreList items={[...seed.facilities, ...seed.facilities.map((f) => ({ ...f, id: `${f.id}-2` }))]} getKey={(f) => f.id} render={(f) => <span className="text-base">{f.name}</span>} />
        </div>
      </Example>

      <Example name="Skeleton (loading)">
        <div className="flex w-full flex-col gap-2" aria-busy="true">
          <Skeleton className="h-6 w-2/3 bg-surface-container" />
          <Skeleton className="h-24 w-full rounded-3xl bg-surface-container" />
        </div>
      </Example>

      <Example name="Buttons">
        <Button>Filled</Button>
        <Button variant="secondary">Tonal</Button>
        <Button variant="outline">Outlined</Button>
        <Button variant="ghost">Text</Button>
      </Example>

      <Example name="BottomSheet / ConfirmDialog">
        <Button variant="outline" onClick={() => setSheet(true)}>BottomSheet</Button>
        <Button variant="outline" onClick={() => setConfirm(true)}>ConfirmDialog</Button>
      </Example>

      <BottomSheet open={sheet} onOpenChange={setSheet} title={t("map.roadDetails")}>
        <p className="text-base">{t("status.blockedHint")}</p>
      </BottomSheet>
      <ConfirmDialog open={confirm} onOpenChange={setConfirm} sentence={t("admin.dismissConfirm")} onConfirm={() => {}} />
    </>
  );
}
