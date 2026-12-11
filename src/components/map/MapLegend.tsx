"use client";
import { useTranslations } from "next-intl";

const ITEMS = [
  { key: "legendBlocked", colour: "bg-status-blocked" },
  { key: "legendAlternate", colour: "bg-brand" },
  { key: "legendOpen", colour: "bg-status-open" },
  { key: "legendUnverified", colour: "bg-[repeating-linear-gradient(90deg,var(--sl-unverified)_0_6px,transparent_6px_10px)]" },
] as const;

export function MapLegend() {
  const t = useTranslations("map");
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2" aria-label={t("legend")} role="list">
      {ITEMS.map((i) => (
        <span key={i.key} role="listitem" className="flex items-center gap-2 text-base text-ink">
          <span aria-hidden className={`h-1.5 w-6 rounded-full ${i.colour}`} />
          {t(i.key)}
        </span>
      ))}
    </div>
  );
}
