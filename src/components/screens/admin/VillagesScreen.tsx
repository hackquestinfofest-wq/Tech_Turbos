"use client";
import { Pencil, Phone, Plus } from "@/components/icons";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ADMINS, StaffGate } from "@/components/admin/StaffGate";
import { useScope } from "@/components/admin/useScope";
import { PageHeader } from "@/components/common/PageHeader";
import { ShowMoreList } from "@/components/common/ShowMoreList";
import { Button } from "@/components/ui/button";
import { newVillage } from "@/lib/data/admin-actions";
import { useSession } from "@/lib/session";
import type { Village } from "@/lib/types";
import { VillageEditor } from "./VillageEditor";

export function VillagesScreen() {
  return (
    <StaffGate roles={ADMINS}>
      <VillagesBody />
    </StaffGate>
  );
}

/** Villages, their boundaries and contact lists. Only super admins add villages. */
function VillagesBody() {
  const t = useTranslations();
  const { villages } = useScope();
  const { role } = useSession();
  const [editing, setEditing] = useState<{ village: Village; isNew: boolean } | null>(null);

  return (
    <>
      <PageHeader
        title={t("nav.villages")}
        action={
          role === "super_admin" && (
            <Button onClick={() => setEditing({ village: newVillage("", villages[0]?.center ?? [15.99, 73.71]), isNew: true })}>
              <Plus aria-hidden className="size-5" />
              {t("admin.addVillage")}
            </Button>
          )
        }
      />
      <section className="card p-2">
        <ShowMoreList
          label={t("nav.villages")}
          items={villages}
          getKey={(v) => v.id}
          render={(v) => (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl px-3 py-3 hover:bg-state-hover">
              <div className="flex min-w-0 flex-col gap-1">
                <span className="font-semibold text-ink">{v.name}</span>
                <span className="text-base text-ink-muted">
                  {t("admin.contactsCount", { count: v.contacts.length })} · {t("admin.boundaryCount", { count: v.boundary.length })}
                </span>
                {v.contacts[0] && (
                  <a href={`tel:${v.contacts[0].phone}`} className="inline-flex min-h-12 items-center gap-2 self-start text-base font-semibold text-brand">
                    <Phone aria-hidden className="size-5" />
                    {v.contacts[0].name} · {v.contacts[0].role}
                  </a>
                )}
              </div>
              <Button size="icon" variant="ghost" aria-label={t("admin.editVillage", { village: v.name })} onClick={() => setEditing({ village: v, isNew: false })}>
                <Pencil aria-hidden className="size-5" />
              </Button>
            </div>
          )}
        />
      </section>
      <VillageEditor state={editing} onClose={() => setEditing(null)} />
    </>
  );
}
