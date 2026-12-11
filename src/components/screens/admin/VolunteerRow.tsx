"use client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { CheckRow } from "@/components/admin/Field";
import { useScope } from "@/components/admin/useScope";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { useRelativeTime } from "@/hooks/useRelativeTime";
import { updateVolunteer } from "@/lib/data/admin-actions";
import type { Volunteer } from "@/lib/data/seed";
import { cn } from "@/lib/utils";

export function VolunteerRow({ volunteer: v }: { volunteer: Volunteer }) {
  const t = useTranslations();
  const ago = useRelativeTime();
  const { villages } = useScope();
  const [confirm, setConfirm] = useState(false);
  const [editVillages, setEditVillages] = useState(false);

  return (
    <div className={cn("flex flex-col gap-2 rounded-2xl px-3 py-3", !v.active && "opacity-70")}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col">
          <span className="flex flex-wrap items-center gap-2 font-semibold text-ink">
            {v.name}
            {v.online && v.active && <span className="rounded-full bg-status-open/10 px-2.5 text-base font-medium text-status-open">{t("admin.online")}</span>}
            {v.invited && <span className="rounded-full bg-active px-2.5 text-base font-medium text-brand">{t("admin.invitedBadge")}</span>}
            {!v.active && <span className="rounded-full bg-surface px-2.5 text-base font-medium text-ink-muted">{t("admin.inactive")}</span>}
          </span>
          <a href={`tel:${v.phone}`} className="text-base text-ink-muted underline-offset-4 hover:underline">{v.phone}</a>
          <span className="text-base text-ink-muted">
            {t("admin.checksDone", { count: v.checksDone })} · {t("admin.lastActive", { time: ago(v.lastActiveAt) })}
          </span>
          <span className="text-base text-ink">{villages.filter((x) => v.villageIds.includes(x.id)).map((x) => x.name).join(", ")}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" aria-expanded={editVillages} onClick={() => setEditVillages((e) => !e)}>{t("admin.assignVillages")}</Button>
          {v.active ? (
            <Button size="sm" variant="ghost" onClick={() => setConfirm(true)}>{t("admin.deactivate")}</Button>
          ) : (
            <Button size="sm" variant="ghost" onClick={() => updateVolunteer(v.uid, { active: true })}>{t("admin.activate")}</Button>
          )}
        </div>
      </div>
      {editVillages && (
        <fieldset className="rounded-2xl border border-line p-2">
          <legend className="px-2 text-base font-medium text-ink">{t("admin.assignVillages")}</legend>
          {villages.map((x) => (
            <CheckRow
              key={x.id}
              id={`vv-${v.uid}-${x.id}`}
              label={x.name}
              checked={v.villageIds.includes(x.id)}
              onChange={(on) => {
                const next = on ? [...v.villageIds, x.id] : v.villageIds.filter((id) => id !== x.id);
                if (next.length > 0) void updateVolunteer(v.uid, { villageIds: next });
              }}
            />
          ))}
        </fieldset>
      )}
      <ConfirmDialog open={confirm} onOpenChange={setConfirm} sentence={t("admin.deactivateConfirm", { name: v.name })} onConfirm={() => updateVolunteer(v.uid, { active: false })} />
    </div>
  );
}
