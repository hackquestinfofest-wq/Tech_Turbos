"use client";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { StatusPill } from "@/components/common/StatusPill";
import { Phone } from "@/components/icons";
import { useRoadStatuses } from "@/hooks/useRoadStatuses";
import { nearestSavedPlaces } from "@/lib/assistant/saved";
import { useAppState } from "@/lib/data/store";
import { useSession } from "@/lib/session";

/** The nearest places saved on this phone, for when the assistant cannot be reached. */
export function SavedPlaces() {
  const t = useTranslations();
  const { villageId } = useSession();
  const snapshot = useAppState((s) => s.snapshot);
  const statuses = useRoadStatuses();
  const places = useMemo(
    () => nearestSavedPlaces(snapshot.villages.find((v) => v.id === villageId), snapshot.facilities, snapshot.roads, statuses),
    [snapshot, villageId, statuses],
  );

  if (!places.length) return <p className="text-base text-ink-muted">{t("assistant.noSavedPlaces")}</p>;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-base font-semibold text-ink">{t("assistant.nearestSaved")}</p>
      <ul className="flex flex-col divide-y divide-line rounded-2xl border border-line">
        {places.map(({ facility, km, access }) => (
          <li key={facility.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
            <div className="min-w-0">
              <p className="text-base font-medium text-ink">{facility.name}</p>
              <p className="text-sm text-ink-muted">
                {t(`services.${facility.type}`)} · {t("assistant.km", { km })}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill status={access} />
              {facility.phone && (
                <a href={`tel:${facility.phone}`} aria-label={t("assistant.callPlace", { name: facility.name })} className="inline-flex size-12 items-center justify-center rounded-full border border-line text-brand">
                  <Phone aria-hidden className="size-5" />
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
