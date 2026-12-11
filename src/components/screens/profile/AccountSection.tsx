"use client";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LogOut } from "@/components/icons";
import { Link } from "@/i18n/navigation";
import { signOutStaff } from "@/lib/firebase/sign-in";
import { useAppState } from "@/lib/data/store";
import { setSession, useSession } from "@/lib/session";
import type { Role } from "@/lib/types";

const ROLE_LABEL: Record<Role, string> = {
  resident: "roleResident",
  volunteer: "roleVolunteer",
  village_admin: "roleVillageAdmin",
  super_admin: "roleSuperAdmin",
  viewer: "roleViewer",
};

/** Account. In simulation (sample) mode a role picker replaces sign-in (DECISIONS.md #10, #59). */
export function AccountSection() {
  const t = useTranslations("profile");
  const tn = useTranslations("nav");
  const ta = useTranslations("auth");
  const demo = useAppState((s) => s.demo);
  const { role, villageId } = useSession();

  return (
    <section aria-labelledby="account" className="flex flex-col gap-3 card p-5">
      <h2 id="account" className="text-xl font-semibold">{t("account")}</h2>
      {demo ? (
        <div className="flex flex-col gap-2">
          <label htmlFor="role" className="text-base font-medium text-ink">{t("role")}</label>
          <Select value={role} onValueChange={(r) => setSession({ role: r as Role, uid: r === "resident" ? null : `demo-${r}`, villages: staffVillages(villageId) })}>
            <SelectTrigger id="role" className="w-full rounded-full sm:max-w-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
                <SelectItem key={r} value={r}>{t(ROLE_LABEL[r])}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-base text-ink-muted">{t("demoRoleHint")}</p>
          {role !== "resident" && (
            <Button asChild variant="outline" className="self-start">
              <Link href="/control">{t("openControlRoom")}</Link>
            </Button>
          )}
        </div>
      ) : (
        <p className="text-base text-ink">{t("role")}: {t(ROLE_LABEL[role])}</p>
      )}
      {role !== "resident" && !demo && (
        <Button variant="outline" className="self-start" onClick={() => void signOutStaff()}>
          <LogOut aria-hidden className="size-5" />
          {ta("signOut")}
        </Button>
      )}
      {role === "resident" && !demo && (
        <Button asChild variant="outline" className="self-start">
          <Link href="/signin">{tn("signIn")}</Link>
        </Button>
      )}
    </section>
  );
}

/** A staff role looks after the village GPS found first, plus the two sample villages that hold demo data. */
function staffVillages(gpsVillage: string) {
  return [gpsVillage, ...["shelwadi", "kasarde"].filter((v) => v !== gpsVillage)];
}
