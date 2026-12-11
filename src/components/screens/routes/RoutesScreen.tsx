"use client";
import { WhenReady } from "@/components/common/ScreenSkeleton";
import { Check, Navigation } from "@/components/icons";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { RiskBadge } from "@/components/screens/routes/RiskBadge";
import { useRelativeTime } from "@/hooks/useRelativeTime";
import { useRoadStatuses } from "@/hooks/useRoadStatuses";
import { requestedRouteChecks, requestRouteCheck } from "@/lib/data/actions";
import { useAppState } from "@/lib/data/store";
import { rankRoutes } from "@/lib/routes";
import { useSession } from "@/lib/session";
import { SafetyBadge } from "./SafetyBadge";

export function RoutesScreen() {
  return (
    <WhenReady>
      <RoutesScreenBody />
    </WhenReady>
  );
}

function RoutesScreenBody() {
  const t = useTranslations();
  const ago = useRelativeTime();
  const routes = useAppState((s) => s.snapshot.routes);
  const { villageId } = useSession();
  const statuses = useRoadStatuses();
  const [requested, setRequested] = useState<string[]>(() => (typeof window === "undefined" ? [] : requestedRouteChecks()));
  const ranked = useMemo(() => rankRoutes(routes.filter((r) => r.fromVillageId === villageId), statuses), [routes, villageId, statuses]);

  return (
    <>
      <PageHeader title={t("routes.title")} />
      {ranked.length === 0 && <EmptyState message={t("empty.noRoutes")} icon={Navigation} />}
      <ul className="grid gap-4 lg:grid-cols-3">
        {ranked.map(({ route, km, minutes, safety, lastCheckedAt }) => {
          const sent = requested.includes(route.id);
          return (
            <li key={route.id} className="flex flex-col gap-3 rounded-3xl bg-background p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[1.375rem] leading-tight text-ink">{t("routes.to", { place: route.toPlace })}</h2>
                <SafetyBadge safety={safety} />
              </div>
              <p className="text-lg text-ink">
                {t("routes.distance", { km })} · {t("routes.duration", { min: minutes })}
              </p>
              <p className="text-base text-ink-muted">
                {route.villagesPassed.length ? t("routes.via", { villages: route.villagesPassed.join(", ") }) : t("routes.direct")}
              </p>
              <p className="text-base text-ink-muted">
                {lastCheckedAt ? t("time.lastChecked", { time: ago(lastCheckedAt) }) : t("time.neverChecked")}
              </p>
              <RiskBadge roadIds={route.roadIds} />
              {sent ? (
                <p role="status" className="flex items-center gap-2 text-base text-ink">
                  <Check aria-hidden className="size-5 text-status-open" />
                  {t("routes.requestSent")}
                </p>
              ) : (
                <Button
                  variant="secondary"
                  className="mt-auto self-start"
                  onClick={async () => {
                    await requestRouteCheck(route.id, route.roadIds, route.fromVillageId);
                    setRequested((r) => [...r, route.id]);
                  }}
                >
                  {t("routes.checkRoute")}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
