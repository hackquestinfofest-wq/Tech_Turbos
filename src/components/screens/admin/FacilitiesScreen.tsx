"use client";
import { Hospital } from "@/components/icons";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ADMINS, StaffGate } from "@/components/admin/StaffGate";
import { useScope } from "@/components/admin/useScope";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { ShowMoreList } from "@/components/common/ShowMoreList";
import { Button } from "@/components/ui/button";
import { setFacilityApproval } from "@/lib/data/admin-actions";
import { useAppState } from "@/lib/data/store";
import type { Facility } from "@/lib/types";

export function FacilitiesScreen() {
  return (
    <StaffGate roles={ADMINS}>
      <FacilitiesBody />
    </StaffGate>
  );
}

/** Approve or reject clinics, schools and pharmacies that volunteers added. */
function FacilitiesBody() {
  const t = useTranslations();
  const { facilities, volunteers } = useAppState((s) => s.snapshot);
  const scope = useScope();
  const [toReject, setToReject] = useState<Facility | null>(null);
  const mine = facilities.filter((f) => scope.has(f.villageId));
  const pending = mine.filter((f) => !f.approved && !f.rejected);
  const approved = mine.filter((f) => f.approved);
  const by = (uid?: string) => volunteers.find((v) => v.uid === uid)?.name ?? t("admin.unknownPerson");

  const row = (f: Facility, actions?: React.ReactNode) => (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl px-3 py-3">
      <div className="flex min-w-0 flex-col">
        <span className="font-semibold text-ink">{f.name}</span>
        <span className="text-base text-ink-muted">
          {t(`services.${f.type}`)}
          {f.addedBy ? ` · ${t("admin.addedBy", { name: by(f.addedBy) })}` : ""}
        </span>
      </div>
      {actions}
    </div>
  );

  return (
    <>
      <PageHeader title={t("nav.facilities")} />
      <section aria-labelledby="pending-title" className="card flex flex-col gap-2 p-3">
        <h2 id="pending-title" className="px-2 pt-2 text-xl font-semibold">{t("admin.pendingFacilities")}</h2>
        {pending.length === 0 ? (
          <p className="px-2 pb-2 text-base text-ink-muted">{t("admin.noPendingFacilities")}</p>
        ) : (
          <ShowMoreList
            items={pending}
            getKey={(f) => f.id}
            render={(f) =>
              row(
                f,
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => setFacilityApproval(f.id, true)}>{t("common.approve")}</Button>
                  <Button size="sm" variant="outline" onClick={() => setToReject(f)}>{t("common.reject")}</Button>
                </div>,
              )
            }
          />
        )}
      </section>
      <section aria-labelledby="approved-title" className="card flex flex-col gap-2 p-3">
        <h2 id="approved-title" className="px-2 pt-2 text-xl font-semibold">{t("admin.approvedFacilities")}</h2>
        {approved.length === 0 ? <EmptyState icon={Hospital} message={t("admin.noFacilities")} /> : <ShowMoreList items={approved} getKey={(f) => f.id} render={(f) => row(f)} />}
      </section>
      <ConfirmDialog
        open={toReject !== null}
        onOpenChange={(o) => !o && setToReject(null)}
        sentence={toReject ? t("admin.rejectConfirm", { name: toReject.name }) : ""}
        onConfirm={() => toReject && setFacilityApproval(toReject.id, false)}
      />
    </>
  );
}
