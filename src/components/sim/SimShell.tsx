"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect } from "react";
import { MapPinned, Phone, Siren, TriangleAlert } from "@/components/icons";
import { AppLogo } from "@/components/shell/AppLogo";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { useLocalValue } from "@/lib/sim/hooks";
import { cn } from "@/lib/utils";

export const SIM_PATHS = ["/sos", "/safe", "/zones", "/control"];
export const isSimPath = (p: string) => SIM_PATHS.some((s) => p === s || p.startsWith(`${s}/`));

const TABS = [
  { href: "/sos", key: "tabSos", icon: Siren },
  { href: "/safe", key: "tabSafe", icon: MapPinned },
  { href: "/zones", key: "tabZones", icon: TriangleAlert },
] as const;

const LANG: Record<string, string> = { en: "EN", hi: "हिं", mr: "मरा", kok: "कों" };

/** Three-tab shell for the simulation: SOS, Safe places, Danger zones. 112 is always on screen. */
export function SimShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations("sim");
  const pathname = usePathname();
  const router = useRouter();
  const locale = useLocale();
  const control = pathname.startsWith("/control");
  const [largeRaw, setLargeRaw] = useLocalValue("sl-sim-large");
  const large = largeRaw === "1";
  const setLarge = (v: boolean) => setLargeRaw(v ? "1" : "0");
  // Install the service worker so every screen and the map pack work in airplane mode.
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);
  useEffect(() => {
    document.documentElement.style.fontSize = large ? "118.75%" : "";
    return () => {
      document.documentElement.style.fontSize = "";
    };
  }, [large]);

  return (
    <div className="sim flex min-h-dvh flex-col bg-background text-body">
      <header className="sticky top-0 z-30 flex items-center gap-1.5 border-b border-line bg-background/95 px-3 py-2 backdrop-blur">
        <AppLogo className="hidden size-9 min-[420px]:block" />
        <span className="truncate rounded-full bg-active px-3 py-1 text-base font-semibold text-deep">{control ? t("controlBadge") : t("simBadge")}</span>
        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            aria-pressed={large}
            onClick={() => setLarge(!large)}
            className="min-h-12 min-w-12 rounded-full border border-line px-3 text-base font-semibold text-deep"
          >
            <span aria-hidden>Aa</span>
            <span className="sr-only">{t("largeText")}</span>
          </button>
          <label className="sr-only" htmlFor="sim-lang">{t("language")}</label>
          <select
            id="sim-lang"
            value={locale}
            onChange={(e) => router.replace(pathname, { locale: e.target.value })}
            className="min-h-12 rounded-full border border-line bg-background px-2 text-base"
          >
            {routing.locales.map((l) => (
              <option key={l} value={l}>{LANG[l] ?? l}</option>
            ))}
          </select>
          <a href="tel:112" className="flex min-h-12 items-center gap-1 rounded-full bg-status-blocked px-3 text-base font-bold text-background">
            <Phone aria-hidden className="size-5" />
            112
          </a>
        </div>
      </header>
      <main id="main" tabIndex={-1} className={cn("mx-auto flex w-full flex-1 flex-col gap-4 px-3 pt-3 outline-none", control ? "max-w-[1400px] pb-6" : "max-w-[640px] pb-28")}>
        {children}
      </main>
      {!control && (
        <nav aria-label={t("nav")} className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-background pb-[env(safe-area-inset-bottom)]">
          <ul className="mx-auto grid max-w-[640px] grid-cols-3">
            {TABS.map(({ href, key, icon: Icon }) => {
              const active = pathname.startsWith(href);
              return (
                <li key={href}>
                  <Link href={href} aria-current={active ? "page" : undefined} className="flex min-h-16 flex-col items-center justify-center gap-1">
                    <span className={cn("flex h-8 w-14 items-center justify-center rounded-full", active ? "bg-active text-brand" : "text-ink-muted")}>
                      <Icon aria-hidden filled={active} className="size-6" />
                    </span>
                    <span className={cn("text-base leading-tight", active ? "font-semibold text-brand" : "text-ink-muted")}>{t(key)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}
