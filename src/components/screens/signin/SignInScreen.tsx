"use client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { WhenReady } from "@/components/common/ScreenSkeleton";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { useAppState } from "@/lib/data/store";
import { cn } from "@/lib/utils";
import { AdminSignIn } from "./AdminSignIn";
import { VolunteerSignIn } from "./VolunteerSignIn";

type Tab = "volunteer" | "admin";

/** Staff sign-in. Residents never need it (SPEC.md › Users). */
export function SignInScreen() {
  return (
    <WhenReady cards={1}>
      <SignInBody />
    </WhenReady>
  );
}

function SignInBody() {
  const t = useTranslations("auth");
  const demo = useAppState((s) => s.demo);
  const [tab, setTab] = useState<Tab>("volunteer");

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-5">
      <PageHeader title={t("title")} />
      <p className="text-base text-ink-muted">{t("residentNote")}</p>
      {demo ? (
        <section className="card flex flex-col items-start gap-4 p-5">
          <p className="text-base text-ink">{t("sampleMode")}</p>
          <Button asChild>
            <Link href="/profile">{t("chooseRole")}</Link>
          </Button>
        </section>
      ) : (
        <section className="card flex flex-col gap-5 p-5">
          <div role="tablist" aria-label={t("title")} className="grid grid-cols-2 gap-1 rounded-full bg-surface p-1">
            {(["volunteer", "admin"] as const).map((id) => (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={tab === id}
                aria-controls={`panel-${id}`}
                id={`tab-${id}`}
                onClick={() => setTab(id)}
                className={cn(
                  "min-h-12 rounded-full px-3 text-base font-semibold transition-colors",
                  tab === id ? "bg-background text-brand shadow-card" : "text-ink-muted hover:text-ink",
                )}
              >
                {t(id === "volunteer" ? "volunteerTab" : "adminTab")}
              </button>
            ))}
          </div>
          <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
            {tab === "volunteer" ? <VolunteerSignIn /> : <AdminSignIn />}
          </div>
        </section>
      )}
    </div>
  );
}
