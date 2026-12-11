"use client";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link } from "@/i18n/navigation";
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

/** Account. In sample mode a role picker lets every screen be tried (DECISIONS.md #10). */
export function AccountSection() {
  const t = useTranslations("profile");
  const tn = useTranslations("nav");
  const demo = useAppState((s) => s.demo);
  const { role } = useSession();

  return (
    <section aria-labelledby="account" className="flex flex-col gap-3 rounded-3xl bg-background p-5">
      <h2 id="account" className="text-lg font-medium text-ink">{t("account")}</h2>
      {demo ? (
        <div className="flex flex-col gap-2">
          <label htmlFor="role" className="text-base font-medium text-ink">{t("role")}</label>
          <Select value={role} onValueChange={(r) => setSession({ role: r as Role, uid: r === "resident" ? null : `demo-${r}`, villages: ["shelwadi", "kasarde"] })}>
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
        </div>
      ) : (
        <p className="text-base text-ink">{t("role")}: {t(ROLE_LABEL[role])}</p>
      )}
      {role === "resident" && !demo && (
        <Button asChild variant="outline" className="self-start">
          <Link href="/signin">{tn("signIn")}</Link>
        </Button>
      )}
    </section>
  );
}
