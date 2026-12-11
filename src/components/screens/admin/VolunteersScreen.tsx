"use client";
import { UserPlus } from "@/components/icons";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Field, SelectField } from "@/components/admin/Field";
import { ADMINS, StaffGate } from "@/components/admin/StaffGate";
import { useScope } from "@/components/admin/useScope";
import { ErrorMessage } from "@/components/common/ErrorMessage";
import { PageHeader } from "@/components/common/PageHeader";
import { ShowMoreList } from "@/components/common/ShowMoreList";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { inviteVolunteer, normalisePhone } from "@/lib/data/admin-actions";
import { useAppState } from "@/lib/data/store";
import { VolunteerRow } from "./VolunteerRow";

export function VolunteersScreen() {
  return (
    <StaffGate roles={ADMINS}>
      <VolunteersBody />
    </StaffGate>
  );
}

/** Invite by phone, assign villages, see activity, deactivate. */
function VolunteersBody() {
  const t = useTranslations();
  const volunteers = useAppState((s) => s.snapshot.volunteers);
  const scope = useScope();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [village, setVillage] = useState(scope.villages[0]?.id ?? "");
  const [touched, setTouched] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const e164 = normalisePhone(phone);
  const exists = e164 !== null && volunteers.some((v) => normalisePhone(v.phone) === e164);
  const team = volunteers.filter((v) => (v.role ?? "volunteer") === "volunteer" && v.villageIds.some(scope.has));

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!e164 || !name.trim() || !village || exists) return;
    try {
      await inviteVolunteer(name, e164, village);
      setSent(e164);
      setName("");
      setPhone("");
      setTouched(false);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  return (
    <>
      <PageHeader title={t("nav.volunteers")} />
      <section aria-labelledby="invite-title" className="card flex flex-col gap-4 p-5">
        <h2 id="invite-title" className="text-xl font-semibold">{t("admin.inviteVolunteer")}</h2>
        <form onSubmit={invite} className="grid gap-3 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end" noValidate>
          <Field id="inv-name" label={t("admin.contactName")}>
            <Input id="inv-name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={touched && !name.trim()} />
          </Field>
          <Field id="inv-phone" label={t("auth.phone")}>
            <Input id="inv-phone" type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={touched && (!e164 || exists)} aria-describedby="inv-phone-error" />
          </Field>
          <SelectField id="inv-village" label={t("admin.filterVillage")} value={village} onChange={setVillage} options={scope.villages.map((v) => ({ value: v.id, label: v.name }))} />
          <Button type="submit">
            <UserPlus aria-hidden className="size-5" />
            {t("admin.invite")}
          </Button>
        </form>
        <p id="inv-phone-error" className={touched && (!e164 || exists) ? "text-base text-status-blocked" : "sr-only"}>
          {touched && !e164 ? t("auth.invalidPhone") : touched && exists ? t("admin.alreadyVolunteer") : ""}
        </p>
        {failed && <ErrorMessage kind="sendFailed" />}
        <p role="status" aria-live="polite" className={sent ? "text-base font-medium text-ink" : "sr-only"}>{sent ? t("admin.invited", { phone: sent }) : ""}</p>
      </section>
      <section aria-labelledby="team-title" className="card flex flex-col gap-2 p-3">
        <h2 id="team-title" className="px-2 pt-2 text-xl font-semibold">{t("admin.team", { count: team.length })}</h2>
        <ShowMoreList items={team} getKey={(v) => v.uid} render={(v) => <VolunteerRow volunteer={v} />} />
      </section>
    </>
  );
}
