"use client";
import { Plus, Trash2 } from "@/components/icons";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Field } from "@/components/admin/Field";
import { BottomSheet } from "@/components/common/BottomSheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatBoundary, parseBoundary, parsePoint } from "@/lib/admin";
import { normalisePhone, saveVillage } from "@/lib/data/admin-actions";
import type { Contact, Village } from "@/lib/types";

type State = { village: Village; isNew: boolean } | null;

export function VillageEditor({ state, onClose }: { state: State; onClose: () => void }) {
  const t = useTranslations("admin");
  const title = state?.isNew ? t("addVillage") : state ? t("editVillage", { village: state.village.name }) : "";
  return (
    <BottomSheet open={state !== null} onOpenChange={(o) => !o && onClose()} title={title}>
      {state && <VillageForm key={state.village.id} village={state.village} onClose={onClose} />}
    </BottomSheet>
  );
}

function VillageForm({ village, onClose }: { village: Village; onClose: () => void }) {
  const t = useTranslations();
  const [name, setName] = useState(village.name);
  const [center, setCenter] = useState(`${village.center[0]}, ${village.center[1]}`);
  const [boundary, setBoundary] = useState(formatBoundary(village.boundary));
  const [contacts, setContacts] = useState<Contact[]>(village.contacts);
  const [saving, setSaving] = useState(false);

  const centerPoint = parsePoint(center);
  const points = parseBoundary(boundary);
  const phonesOk = contacts.every((c) => c.name.trim() && normalisePhone(c.phone));
  const valid = name.trim().length > 1 && centerPoint && points !== null && phonesOk;
  const setContact = (i: number, patch: Partial<Contact>) => setContacts((cs) => cs.map((c, j) => (j === i ? { ...c, ...patch } : c)));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || !centerPoint || !points) return;
    setSaving(true);
    await saveVillage({ ...village, name: name.trim(), center: centerPoint, boundary: points, contacts: contacts.map((c) => ({ ...c, phone: normalisePhone(c.phone)! })) });
    setSaving(false);
    onClose();
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-4">
      <Field id="v-name" label={t("admin.villageName")}>
        <Input id="v-name" value={name} onChange={(e) => setName(e.target.value)} required />
      </Field>
      <Field id="v-center" label={t("admin.center")} hint={t("admin.centerHint")}>
        <Input id="v-center" value={center} inputMode="decimal" onChange={(e) => setCenter(e.target.value)} aria-invalid={!centerPoint} />
      </Field>
      <Field id="v-boundary" label={t("admin.boundary")} hint={points === null ? t("admin.boundaryInvalid") : t("admin.boundaryHint")}>
        <Textarea id="v-boundary" value={boundary} onChange={(e) => setBoundary(e.target.value)} className="min-h-28 font-mono" aria-invalid={points === null} />
      </Field>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-base font-medium text-ink">{t("admin.contacts")}</legend>
        {contacts.map((c, i) => (
          <div key={i} className="grid gap-2 rounded-2xl border border-line p-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
            <Field id={`c-name-${i}`} label={t("admin.contactName")}>
              <Input id={`c-name-${i}`} value={c.name} onChange={(e) => setContact(i, { name: e.target.value })} />
            </Field>
            <Field id={`c-phone-${i}`} label={t("admin.contactPhone")}>
              <Input id={`c-phone-${i}`} type="tel" value={c.phone} onChange={(e) => setContact(i, { phone: e.target.value })} aria-invalid={!normalisePhone(c.phone)} />
            </Field>
            <Field id={`c-role-${i}`} label={t("admin.contactRole")}>
              <Input id={`c-role-${i}`} value={c.role} onChange={(e) => setContact(i, { role: e.target.value })} />
            </Field>
            <Button type="button" size="icon" variant="ghost" aria-label={t("admin.removeContact", { name: c.name || "" })} onClick={() => setContacts((cs) => cs.filter((_, j) => j !== i))}>
              <Trash2 aria-hidden className="size-5" />
            </Button>
          </div>
        ))}
        <Button type="button" variant="outline" className="self-start" onClick={() => setContacts((cs) => [...cs, { name: "", phone: "", role: "" }])}>
          <Plus aria-hidden className="size-5" />
          {t("admin.addContact")}
        </Button>
      </fieldset>

      <div className="flex gap-3">
        <Button type="submit" disabled={!valid || saving}>{t("common.save")}</Button>
        <Button type="button" variant="ghost" onClick={onClose}>{t("common.cancel")}</Button>
      </div>
    </form>
  );
}
