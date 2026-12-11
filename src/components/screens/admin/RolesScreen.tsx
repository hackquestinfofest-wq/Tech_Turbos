"use client";
import { useTranslations } from "next-intl";
import { SelectField } from "@/components/admin/Field";
import { StaffGate } from "@/components/admin/StaffGate";
import { useScope } from "@/components/admin/useScope";
import { PageHeader } from "@/components/common/PageHeader";
import { ShowMoreList } from "@/components/common/ShowMoreList";
import { setStaffRole } from "@/lib/data/admin-actions";
import { useAppState } from "@/lib/data/store";
import { useSession } from "@/lib/session";
import type { Role } from "@/lib/types";

const STAFF_ROLES = ["super_admin", "village_admin", "volunteer", "viewer"] as const;
const LABEL = { super_admin: "roleSuperAdmin", village_admin: "roleVillageAdmin", volunteer: "roleVolunteer", viewer: "roleViewer" } as const;

export function RolesScreen() {
  return (
    <StaffGate roles={["super_admin"]}>
      <RolesBody />
    </StaffGate>
  );
}

/** What each role may do, and who has which role. The database enforces it. */
function RolesBody() {
  const t = useTranslations();
  const volunteers = useAppState((s) => s.snapshot.volunteers);
  const { uid } = useSession();
  const { villages } = useScope();
  const staff = volunteers.filter((v) => v.active && !v.invited);
  const count = (r: Role) => staff.filter((v) => (v.role ?? "volunteer") === r).length;

  return (
    <>
      <PageHeader title={t("nav.roles")} />
      <section aria-labelledby="roles-what" className="card flex flex-col gap-3 p-5">
        <h2 id="roles-what" className="text-xl font-semibold">{t("admin.rolesWhat")}</h2>
        <p className="text-base text-ink-muted">{t("admin.rolesIntro")}</p>
        <ul className="grid gap-2 md:grid-cols-2">
          {STAFF_ROLES.map((r) => (
            <li key={r} className="rounded-2xl border border-line p-4 text-base text-ink">
              {t(`admin.${LABEL[r]}`)}
              <span className="mt-1 block text-ink-muted">{t("admin.peopleCount", { count: count(r) })}</span>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="roles-who" className="card flex flex-col gap-2 p-3">
        <h2 id="roles-who" className="px-2 pt-2 text-xl font-semibold">{t("admin.rolesWho")}</h2>
        <ShowMoreList
          items={staff}
          getKey={(v) => v.uid}
          render={(v) => (
            <div className="grid items-end gap-3 rounded-2xl px-3 py-3 sm:grid-cols-[1fr_16rem]">
              <div className="flex min-w-0 flex-col">
                <span className="font-semibold text-ink">{v.name}</span>
                <span className="text-base text-ink-muted">{villages.filter((x) => v.villageIds.includes(x.id)).map((x) => x.name).join(", ")}</span>
              </div>
              <SelectField
                id={`role-${v.uid}`}
                label={t("profile.role")}
                value={v.role ?? "volunteer"}
                onChange={(r) => v.uid !== uid && setStaffRole(v.uid, r as Role)}
                options={STAFF_ROLES.map((r) => ({ value: r, label: t(`profile.${LABEL[r]}`) }))}
              />
            </div>
          )}
        />
      </section>
    </>
  );
}
