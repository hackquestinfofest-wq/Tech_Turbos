"use client";
import { Pencil } from "@/components/icons";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { SelectField } from "@/components/admin/Field";
import { DASHBOARD_ROLES, StaffGate } from "@/components/admin/StaffGate";
import { useScope, useVillageOptions } from "@/components/admin/useScope";
import { PageHeader } from "@/components/common/PageHeader";
import { ShowMoreList } from "@/components/common/ShowMoreList";
import { StatusPill } from "@/components/common/StatusPill";
import { Button } from "@/components/ui/button";
import { useRoadStatuses } from "@/hooks/useRoadStatuses";
import { servicesCutBy } from "@/lib/admin";
import { useAppState } from "@/lib/data/store";
import { isAdmin, useSession } from "@/lib/session";
import type { Road } from "@/lib/types";
import { RoadEditor } from "./RoadEditor";

export function RoadsScreen() {
  return (
    <StaffGate roles={DASHBOARD_ROLES}>
      <RoadsBody />
    </StaffGate>
  );
}

/** Roads and the services each one leads to. Viewers can look; admins edit. */
function RoadsBody() {
  const t = useTranslations();
  const { roads, facilities } = useAppState((s) => s.snapshot);
  const statuses = useRoadStatuses();
  const scope = useScope();
  const { role } = useSession();
  const options = useVillageOptions(t("common.all"));
  const [village, setVillage] = useState("all");
  const [editing, setEditing] = useState<Road | null>(null);
  const shown = roads.filter((r) => scope.has(r.villageId) && (village === "all" || r.villageId === village));

  return (
    <>
      <PageHeader title={t("nav.roads")} />
      {options.length > 2 && <SelectField id="r-village" label={t("admin.filterVillage")} value={village} onChange={setVillage} options={options} className="sm:max-w-xs" />}
      <section className="card p-2">
        <ShowMoreList
          label={t("nav.roads")}
          items={shown}
          getKey={(r) => r.id}
          render={(road) => {
            const services = servicesCutBy(road, facilities);
            return (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl px-3 py-3 hover:bg-state-hover">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-ink">{road.name}</span>
                    <span className="rounded-full bg-surface px-2.5 text-base text-ink-muted">{road.shortCode}</span>
                  </span>
                  <span className="text-base text-ink-muted">
                    {services.length ? services.map((f) => `${t(`services.${f.type}`)} · ${f.name}`).join(", ") : t("admin.noLinkedServices")}
                  </span>
                </div>
                <StatusPill status={statuses.get(road.id)?.status ?? "unverified"} />
                {isAdmin(role) && (
                  <Button size="icon" variant="ghost" aria-label={t("admin.editRoad", { road: road.name })} onClick={() => setEditing(road)}>
                    <Pencil aria-hidden className="size-5" />
                  </Button>
                )}
              </div>
            );
          }}
        />
      </section>
      <RoadEditor road={editing} onClose={() => setEditing(null)} />
    </>
  );
}
