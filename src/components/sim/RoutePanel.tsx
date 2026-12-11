"use client";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import {
  Hospital,
  Navigation,
  TriangleAlert,
  Users,
  Waypoints,
} from "@/components/icons";
import type { LatLng, Pack } from "@/lib/sim/pack";
import type { Route } from "@/lib/sim/route";
import { SAMPLE_ZONES } from "@/lib/sim/zones";
import { cn } from "@/lib/utils";
import { Guidance } from "./Guidance";
import { LazyOfflineMap } from "./LazyOfflineMap";

const ICON = { clinic: Hospital, shelter: Users, relay: Waypoints } as const;

export function useFormat() {
  const t = useTranslations("sim");
  return {
    time: (s: number) =>
      s < 3600
        ? t("minutes", { n: Math.max(1, Math.round(s / 60)) })
        : t("hours", {
            h: Math.floor(s / 3600),
            m: Math.round((s % 3600) / 60),
          }),
    dist: (m: number) =>
      m < 1000
        ? t("metres", { n: Math.round(m / 10) * 10 })
        : t("km", { n: (m / 1000).toFixed(1) }),
  };
}

/** Map with the routes, one card per safe place, and spoken guidance for the chosen one. */
export function RoutePanel({
  pack,
  from,
  routes,
  mapLabel,
}: {
  pack: Pack;
  from: LatLng;
  routes: Route[];
  mapLabel: string;
}) {
  const t = useTranslations("sim");
  const f = useFormat();
  const [chosen, setChosen] = useState(0);
  const [step, setStep] = useState<number | null>(null);
  const route = routes[chosen] ?? routes[0];
  const target =
    route && step !== null
      ? (route.steps[step]?.at ??
        ([route.place.lat, route.place.lon] as LatLng))
      : null;
  const choose = (i: number) => {
    setChosen(i);
    setStep(null);
  };

  const lines = useMemo(
    () => routes.map((r, i) => ({ points: r.points, main: i === chosen })),
    [routes, chosen],
  );
  const pins = useMemo(
    () => [
      { at: from, label: t("you"), kind: "me" as const },
      ...routes.map((r, i) => ({
        at: [r.place.lat, r.place.lon] as LatLng,
        label: r.place.name,
        kind: "place" as const,
        selected: i === chosen,
        onClick: () => choose(i),
      })),
      ...(target
        ? [
            {
              at: target,
              label: t("guideTarget"),
              kind: "sos" as const,
              selected: true,
            },
          ]
        : []),
    ],
    // choose only calls setters
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [from, routes, chosen, t, target?.[0], target?.[1]],
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="h-[46dvh] min-h-72 overflow-hidden rounded-3xl border border-line">
        <LazyOfflineMap
          pack={pack}
          center={target ?? from}
          zoom={target ? 16 : 13}
          zones={SAMPLE_ZONES}
          routes={lines}
          pins={pins}
          label={mapLabel}
          className="h-full w-full"
        />
      </div>
      {route && step !== null && (
        <Guidance
          route={route}
          step={step}
          setStep={setStep}
          onStop={() => setStep(null)}
        />
      )}
      {step === null && (
        <ol className="flex flex-col gap-2" data-testid="route-list">
          {routes.map((r, i) => {
            const Icon = ICON[r.place.kind];
            return (
              <li key={r.place.id}>
                <button
                  type="button"
                  aria-pressed={i === chosen}
                  onClick={() => choose(i)}
                  className={cn(
                    "flex min-h-12 w-full items-start gap-3 rounded-2xl border p-3 text-left",
                    i === chosen
                      ? "border-brand bg-active"
                      : "border-line bg-background",
                  )}
                >
                  <Icon
                    aria-hidden
                    className="mt-0.5 size-6 shrink-0 text-brand"
                  />
                  <span className="flex flex-col gap-0.5">
                    <span className="text-lg font-semibold text-ink">
                      {r.place.name}
                    </span>
                    <span className="text-base">
                      {t(`kind.${r.place.kind}`)} · {f.time(r.seconds)} ·{" "}
                      {f.dist(r.metres)}
                    </span>
                    {r.floodWarning && (
                      <span className="flex items-center gap-1 text-base font-semibold text-status-blocked">
                        <TriangleAlert aria-hidden className="size-5" />
                        {t("floodWarning")}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
      {route && step === null && (
        <button
          type="button"
          onClick={() => setStep(0)}
          className="flex min-h-14 items-center justify-center gap-2 rounded-full bg-brand px-6 text-lg font-semibold text-background"
          data-testid="start-guidance"
        >
          <Navigation aria-hidden className="size-5" />
          {t("startGuidance")}
        </button>
      )}
      <p className="text-base text-ink-muted">{t("routeNote")}</p>
    </div>
  );
}
