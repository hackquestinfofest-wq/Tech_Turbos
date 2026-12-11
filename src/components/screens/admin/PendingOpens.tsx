"use client";
import { useTranslations } from "next-intl";
import { CircleCheck, ShieldCheck } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useRelativeTime } from "@/hooks/useRelativeTime";
import { rejectPendingOpen, setRoadStatus } from "@/lib/data/admin-actions";
import { useAppState } from "@/lib/data/store";

/**
 * Roads a trained responder marked open. Residents see a road as open only
 * after the panchayat approves it here (SPEC.md › USERS AND ROLES).
 */
export function PendingOpens({ villageIds }: { villageIds: string[] | "all" }) {
  const t = useTranslations();
  const ago = useRelativeTime();
  const { roads, volunteers } = useAppState((s) => s.snapshot);
  const items = roads.filter(
    (r) =>
      r.pendingOpenAt &&
      r.pendingOpenAt > (r.verifiedAt ?? 0) &&
      (villageIds === "all" || villageIds.includes(r.villageId)),
  );
  if (!items.length) return null;
  const nameOf = (uid?: string | null) => volunteers.find((v) => v.uid === uid)?.name ?? t("admin.aResponder");

  return (
    <section aria-labelledby="pending-opens" data-testid="pending-opens" className="flex flex-col gap-3 card p-5">
      <h2 id="pending-opens" className="flex items-center gap-2 text-xl font-semibold text-ink">
        <ShieldCheck aria-hidden className="size-6 text-brand" />
        {t("admin.pendingOpenTitle")}
      </h2>
      <p className="text-base text-ink-muted">{t("admin.pendingOpenHint")}</p>
      <ul className="flex flex-col divide-y divide-line">
        {items.map((r) => (
          <li key={r.id} className="flex flex-col gap-2 py-3">
            <p className="text-base text-ink">
              <span className="font-medium">{r.name}</span>
              {": "}
              {t("admin.pendingOpenItem", { name: nameOf(r.pendingOpenBy), time: ago(r.pendingOpenAt!) })}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button className="h-auto max-w-full shrink bg-status-open py-2 whitespace-normal hover:bg-status-open" onClick={() => setRoadStatus(r.id, "open")}>
                <CircleCheck aria-hidden />
                {t("admin.approveOpen")}
              </Button>
              <Button variant="outline" onClick={() => rejectPendingOpen(r.id)}>
                {t("admin.keepStatus")}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
