"use client";
import { Phone } from "@/components/icons";
import { useLocale, useTranslations } from "next-intl";
import { PageHeader } from "@/components/common/PageHeader";
import { WhenReady } from "@/components/common/ScreenSkeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { useAppState } from "@/lib/data/store";
import { setSession, useSession } from "@/lib/session";
import { AccountSection } from "./AccountSection";
import { OfflineSection } from "./OfflineSection";

const LANGUAGE_NAMES: Record<Locale, string> = { en: "English", hi: "हिन्दी", mr: "मराठी", kok: "कोंकणी" };

export function ProfileScreen() {
  return (
    <WhenReady>
      <ProfileBody />
    </WhenReady>
  );
}

function ProfileBody() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const villages = useAppState((s) => s.snapshot.villages);
  const { villageId } = useSession();

  return (
    <>
      <PageHeader title={t("profile.title")} />
      <section className="grid gap-5 rounded-3xl bg-background p-5 md:grid-cols-2">
        <Field id="lang" label={t("profile.language")}>
          <Select value={locale} onValueChange={(l) => router.replace(pathname, { locale: l as Locale })}>
            <SelectTrigger id="lang" className="w-full rounded-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {routing.locales.map((l) => (
                <SelectItem key={l} value={l} lang={l}>
                  {LANGUAGE_NAMES[l]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field id="village" label={t("profile.village")}>
          <Select value={villageId} onValueChange={(v) => setSession({ villageId: v })}>
            <SelectTrigger id="village" className="w-full rounded-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {villages.map((v) => (
                <SelectItem key={v.id} value={v.id}>
                  {v.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </section>

      <OfflineSection />

      <section aria-labelledby="sos" className="flex flex-col gap-3 rounded-3xl bg-background p-5">
        <h2 id="sos" className="text-lg font-medium text-ink">{t("profile.emergency")}</h2>
        <div className="flex flex-wrap gap-3">
          <a href="tel:108" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-brand-dark px-5 text-base font-medium text-background">
            <Phone aria-hidden className="size-5" /> {t("assistant.ambulance")}
          </a>
          <a href="tel:112" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-brand-dark px-5 text-base font-medium text-background">
            <Phone aria-hidden className="size-5" /> {t("assistant.emergency")}
          </a>
        </div>
      </section>

      <AccountSection />
    </>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-base font-medium text-ink">{label}</label>
      {children}
    </div>
  );
}
