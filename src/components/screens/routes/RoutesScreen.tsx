"use client";
import { WhenReady } from "@/components/common/ScreenSkeleton";
import { Check, Navigation, Phone, Siren } from "@/components/icons";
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

  const checked = ranked.filter((r) => r.safety === "checked");
  const waiting = ranked.filter((r) => r.safety !== "checked");
  const ask = async (routeId: string, roadIds: string[], fromVillageId: string) => {
    await requestRouteCheck(routeId, roadIds, fromVillageId);
    setRequested((r) => [...r, routeId]);
  };

  return (
    <>
      <PageHeader title={t("routes.title")} />
      {ranked.length === 0 && <EmptyState message={t("empty.noRoutes")} icon={Navigation} />}
      {ranked.length > 0 && checked.length === 0 && <NoCheckedRoad />}
      <ul className="grid gap-4 lg:grid-cols-3">
        {checked.map(({ route, km, minutes, safety, lastCheckedAt }) => (
          <li key={route.id} className="flex flex-col gap-3 card p-5">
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
            <p className="text-base text-ink">{t("routes.checkedNote")}</p>
            <RiskBadge roadIds={route.roadIds} />
          </li>
        ))}
      </ul>
      {waiting.length > 0 && (
        <section aria-labelledby="waiting-check" className="flex flex-col gap-3 card p-5" data-testid="waiting-check">
          <h2 id="waiting-check" className="text-xl font-semibold text-ink">{t("routes.waitingTitle")}</h2>
          <p className="text-base text-ink-muted">{t("routes.waitingHint")}</p>
          <ul className="flex flex-col divide-y divide-line">
            {waiting.map(({ route, safety }) => (
              <li key={route.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span className="text-base font-medium text-ink">{t("routes.to", { place: route.toPlace })}</span>
                <SafetyBadge safety={safety} />
                {requested.includes(route.id) ? (
                  <p role="status" className="flex w-full items-center gap-2 text-base text-ink">
                    <Check aria-hidden className="size-5 text-status-open" />
                    {t("routes.requestSent")}
                  </p>
                ) : (
                  <Button variant="secondary" onClick={() => ask(route.id, route.roadIds, route.fromVillageId)}>
                    {t("routes.checkRoute")}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

/** Safety rule 3: no checked road means no route, and help comes first. */
function NoCheckedRoad() {
  const t = useTranslations();
  return (
    <div data-testid="no-checked-road" className="flex flex-col gap-3 rounded-3xl border-2 border-status-blocked bg-background p-5">
      <p className="flex items-center gap-2 text-lg font-semibold text-ink">
        <Siren aria-hidden className="size-6 text-status-blocked" />
        {t("routes.noCheckedTitle")}
      </p>
      <p className="text-base text-ink">{t("routes.noCheckedBody")}</p>
      <div className="flex flex-wrap gap-3">
        <a href="tel:108" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-status-blocked px-5 text-base font-semibold text-white">
          <Phone aria-hidden className="size-5" /> {t("assistant.ambulance")}
        </a>
        <a href="tel:112" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-status-blocked px-5 text-base font-semibold text-white">
          <Phone aria-hidden className="size-5" /> {t("assistant.emergency")}
        </a>
      </div>
    </div>
  );
}
