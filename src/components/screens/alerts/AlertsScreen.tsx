"use client";
import { WhenReady } from "@/components/common/ScreenSkeleton";
import { BellOff, CircleCheck, CircleHelp, CircleX, TriangleAlert } from "@/components/icons";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { ShowMoreList } from "@/components/common/ShowMoreList";
import { useRelativeTime } from "@/hooks/useRelativeTime";
import { useAppState } from "@/lib/data/store";
import { useSession } from "@/lib/session";
import type { StatusAlert } from "@/lib/types";

const ICON: Record<StatusAlert["kind"], { icon: typeof CircleX; colour: string }> = {
  blocked: { icon: CircleX, colour: "text-status-blocked" },
  opened: { icon: CircleCheck, colour: "text-status-open" },
  conflict: { icon: TriangleAlert, colour: "text-status-unverified" },
  unverified: { icon: CircleHelp, colour: "text-status-unverified" },
};

/** Status changes for the user's village, in plain language. */
export function AlertsScreen() {
  return (
    <WhenReady>
      <AlertsScreenBody />
    </WhenReady>
  );
}

function AlertsScreenBody() {
  const t = useTranslations();
  const ago = useRelativeTime();
  const { alerts, roads } = useAppState((s) => s.snapshot);
  const { villageId } = useSession();
  const mine = useMemo(() => alerts.filter((a) => a.villageId === villageId).sort((a, b) => b.at - a.at), [alerts, villageId]);
  const roadName = (id: string) => roads.find((r) => r.id === id)?.name ?? "";

  return (
    <>
      <PageHeader title={t("alerts.title")} />
      {mine.length === 0 ? (
        <EmptyState message={t("empty.noAlerts")} icon={BellOff} />
      ) : (
        <div className="rounded-3xl bg-background p-2">
          <ShowMoreList
            items={mine}
            getKey={(a) => a.id}
            label={t("alerts.title")}
            render={(a) => {
              const { icon: Icon, colour } = ICON[a.kind];
              return (
                <div className="flex items-start gap-4 rounded-2xl px-3 py-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-container">
                    <Icon aria-hidden className={`size-5 ${colour}`} />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="text-base text-ink">{t(`alerts.${a.kind}`, { road: roadName(a.roadId) })}</p>
                    <p className="text-base text-ink-muted">{ago(a.at)}</p>
                  </div>
                </div>
              );
            }}
          />
        </div>
      )}
    </>
  );
}
