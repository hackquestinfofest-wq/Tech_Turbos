"use client";
import { ChevronRight } from "@/components/icons";
import { useTranslations } from "next-intl";
import { StatusPill } from "./StatusPill";
import { cn } from "@/lib/utils";
import { useRelativeTime } from "@/hooks/useRelativeTime";
import type { DerivedStatus } from "@/lib/status";
import type { Facility, Road } from "@/lib/types";

/** A road with its status, last check, services cut off and any late reports. */
export function RoadCard({
  road,
  derived,
  facilities,
  onSelect,
  flat = false,
}: {
  road: Road;
  derived: DerivedStatus;
  facilities: Facility[];
  onSelect?: (road: Road) => void;
  /** Render as a list row inside a card (Gmail-style) instead of its own card */
  flat?: boolean;
}) {
  const t = useTranslations();
  const ago = useRelativeTime();
  const cut = derived.status === "open" ? [] : facilities.filter((f) => road.serviceIds.includes(f.id));
  const late = derived.lateReports.at(-1);

  const body = (
    <>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="text-lg font-medium text-ink">{road.name}</h3>
        <StatusPill status={derived.status} />
      </div>
      <p className="text-base text-ink-muted">
        {derived.lastCheckedAt
          ? t("time.lastChecked", { time: ago(derived.lastCheckedAt) })
          : t("time.neverChecked")}
      </p>
      {cut.length > 0 && (
        <p className="text-base text-ink">
          <span className="font-medium">{t("services.affected")}: </span>
          {cut.map((f) => f.name).join(", ")}
        </p>
      )}
      {late && (
        <p className="text-base text-ink-muted">
          {t("time.lateReport", { time: ago(late.clientTimestamp) })} · {t(`report.${late.status}`)}
        </p>
      )}
    </>
  );

  if (!onSelect) {
    return <article className={cn("flex flex-col gap-2 p-4", flat ? "" : "rounded-3xl bg-background")}>{body}</article>;
  }
  return (
    <button
      type="button"
      onClick={() => onSelect(road)}
      className={cn(
        "flex w-full items-center gap-3 p-4 text-left",
        flat ? "rounded-2xl hover:bg-state-hover active:bg-surface-container" : "rounded-3xl bg-background transition-shadow hover:shadow-elev-1 active:bg-surface-container",
      )}
    >
      <div className="flex flex-1 flex-col gap-2">{body}</div>
      <ChevronRight aria-hidden className="size-5 shrink-0 text-ink-muted" />
    </button>
  );
}
