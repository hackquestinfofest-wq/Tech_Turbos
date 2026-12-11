"use client";
import { ShieldCheck } from "@/components/icons";
import { useTranslations } from "next-intl";
import { EmptyState } from "@/components/common/EmptyState";
import { WhenReady } from "@/components/common/ScreenSkeleton";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { useAppState } from "@/lib/data/store";
import { useSession } from "@/lib/session";
import type { Role } from "@/lib/types";

/**
 * Shows a staff screen only to the roles allowed to use it. This is for
 * clarity only: the Firestore rules are what actually protect the data.
 */
export function StaffGate({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  return (
    <WhenReady>
      <Gate roles={roles}>{children}</Gate>
    </WhenReady>
  );
}

function Gate({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const t = useTranslations();
  const { role } = useSession();
  const demo = useAppState((s) => s.demo);
  if (roles.includes(role)) return <>{children}</>;
  return (
    <div data-testid="staff-gate">
      <EmptyState
        icon={ShieldCheck}
        message={demo ? t("admin.noAccessSim") : t("admin.noAccess")}
        action={
          <Button asChild>
            <Link href={demo ? "/profile" : "/signin"}>{demo ? t("auth.chooseRole") : t("nav.signIn")}</Link>
          </Button>
        }
      />
    </div>
  );
}

export const VERIFIERS: Role[] = ["volunteer", "village_admin", "super_admin"];
export const ADMINS: Role[] = ["village_admin", "super_admin"];
export const DASHBOARD_ROLES: Role[] = ["village_admin", "super_admin", "viewer"];
