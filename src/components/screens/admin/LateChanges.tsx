"use client";
import { useTranslations } from "next-intl";
import { Clock } from "@/components/icons";
import { useRelativeTime } from "@/hooks/useRelativeTime";
import { useAppState } from "@/lib/data/store";

/**
 * Changes that reached the server after a newer check on the same road. They
 * never overwrite the newer check; they are listed here so nothing is lost.
 */
export function LateChanges({ villageIds }: { villageIds: string[] | "all" }) {
  const t = useTranslations();
  const ago = useRelativeTime();
  const { conflicts, roads } = useAppState((s) => s.snapshot);
  const items = conflicts
    .filter((c) => villageIds === "all" || villageIds.includes(c.villageId))
    .sort((a, b) => b.detectedAt - a.detectedAt)
    .slice(0, 5);
  if (!items.length) return null;
  const roadName = (id: string) => roads.find((r) => r.id === id)?.name ?? id;

  return (
    <section aria-labelledby="late-changes" data-testid="late-changes" className="flex flex-col gap-3 card p-5">
      <h2 id="late-changes" className="flex items-center gap-2 text-xl font-semibold text-ink">
        <Clock aria-hidden className="size-6 text-ink-muted" />
        {t("admin.lateTitle")}
      </h2>
      <p className="text-base text-ink-muted">{t("admin.lateHint")}</p>
      <ul className="flex flex-col divide-y divide-line">
        {items.map((c) => (
          <li key={c.id} className="py-2 text-base text-ink">
            <span className="font-medium">{roadName(c.roadId)}</span>
            {": "}
            {t("admin.lateItem", {
              claimed: t(c.claimed === "open" ? "status.open" : c.claimed === "blocked" ? "status.blocked" : "status.unverified"),
              made: ago(c.clientTimestamp),
              checked: ago(c.serverVerifiedAt),
            })}
          </li>
        ))}
      </ul>
    </section>
  );
}
