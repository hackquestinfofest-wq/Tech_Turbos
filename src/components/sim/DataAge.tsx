"use client";
import { useTranslations } from "next-intl";
import { TriangleAlert } from "@/components/icons";
import type { PackState } from "@/lib/sim/hooks";
import { packAgeDays } from "@/lib/sim/pack";

/** Age of the installed map data. Older than 7 days: "Check the data before you travel." */
export function DataAge({ pack, now }: { pack: PackState; now: number }) {
  const t = useTranslations("sim");
  if (pack.status === "loading") return null;
  if (pack.status === "missing")
    return <p role="alert" className="rounded-2xl bg-status-unverified/15 p-3 text-base font-semibold text-ink">{t("packMissing")}</p>;
  const days = packAgeDays(pack.pack.meta, now);
  const kb = Object.values(pack.pack.meta.sizes).reduce((a, b) => a + b, 0) / 1e6;
  return (
    <div className="flex flex-col gap-2" data-testid="data-age">
      {days > 7 && (
        <p role="alert" className="flex items-center gap-2 rounded-2xl bg-status-unverified/15 p-3 text-base font-semibold text-ink">
          <TriangleAlert aria-hidden className="size-5 text-status-blocked" />
          {t("dataOld")}
        </p>
      )}
      <p className="text-base text-ink-muted">
        {t("dataAge", { area: pack.pack.meta.area, date: pack.pack.meta.date, days, mb: kb.toFixed(1) })}
      </p>
    </div>
  );
}
