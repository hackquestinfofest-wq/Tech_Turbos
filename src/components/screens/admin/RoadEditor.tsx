"use client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { CheckRow, Field } from "@/components/admin/Field";
import { BottomSheet } from "@/components/common/BottomSheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { servicesCutBy } from "@/lib/admin";
import { saveRoad, type RoadEdit } from "@/lib/data/admin-actions";
import { useAppState } from "@/lib/data/store";
import type { Road } from "@/lib/types";

/** Edit a road and the services it links to, with a live preview of what a block cuts off. */
export function RoadEditor({ road, onClose }: { road: Road | null; onClose: () => void }) {
  const t = useTranslations();
  return (
    <BottomSheet open={road !== null} onOpenChange={(o) => !o && onClose()} title={road ? t("admin.editRoad", { road: road.name }) : ""}>
      {road && <RoadForm key={road.id} road={road} onClose={onClose} />}
    </BottomSheet>
  );
}

function RoadForm({ road, onClose }: { road: Road; onClose: () => void }) {
  const t = useTranslations();
  const facilities = useAppState((s) => s.snapshot.facilities);
  const [edit, setEdit] = useState<RoadEdit>({ name: road.name, shortCode: road.shortCode, from: road.from, to: road.to, serviceIds: road.serviceIds });
  const [saving, setSaving] = useState(false);
  const choices = facilities.filter((f) => f.approved && f.villageId === road.villageId);
  const preview = servicesCutBy(edit, facilities);
  const valid = edit.name.trim().length > 1 && /^[A-Za-z0-9]{2,10}$/.test(edit.shortCode.trim());
  const set = (patch: Partial<RoadEdit>) => setEdit((e) => ({ ...e, ...patch }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setSaving(true);
    await saveRoad(road.id, edit);
    setSaving(false);
    onClose();
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-4">
      <Field id="rd-name" label={t("admin.roadName")}>
        <Input id="rd-name" value={edit.name} onChange={(e) => set({ name: e.target.value })} required />
      </Field>
      <Field id="rd-code" label={t("admin.shortCode")} hint={t("admin.shortCodeHint")}>
        <Input id="rd-code" value={edit.shortCode} maxLength={10} onChange={(e) => set({ shortCode: e.target.value.toUpperCase() })} aria-invalid={!/^[A-Za-z0-9]{2,10}$/.test(edit.shortCode.trim())} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="rd-from" label={t("admin.from")}>
          <Input id="rd-from" value={edit.from} onChange={(e) => set({ from: e.target.value })} />
        </Field>
        <Field id="rd-to" label={t("admin.to")}>
          <Input id="rd-to" value={edit.to} onChange={(e) => set({ to: e.target.value })} />
        </Field>
      </div>
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-base font-medium text-ink">{t("admin.linkedServices")}</legend>
        {choices.map((f) => (
          <CheckRow
            key={f.id}
            id={`svc-${f.id}`}
            label={`${t(`services.${f.type}`)} · ${f.name}`}
            checked={edit.serviceIds.includes(f.id)}
            onChange={(on) => set({ serviceIds: on ? [...edit.serviceIds, f.id] : edit.serviceIds.filter((id) => id !== f.id) })}
          />
        ))}
      </fieldset>
      <div className="rounded-2xl bg-status-blocked/5 p-4" aria-live="polite">
        <p className="text-base font-semibold text-ink">{t("admin.previewChange")}</p>
        <p className="text-base text-ink">{preview.length ? preview.map((f) => f.name).join(", ") : t("admin.previewNone")}</p>
      </div>
      <div className="flex gap-3">
        <Button type="submit" disabled={!valid || saving}>{t("common.save")}</Button>
        <Button type="button" variant="ghost" onClick={onClose}>{t("common.cancel")}</Button>
      </div>
    </form>
  );
}
