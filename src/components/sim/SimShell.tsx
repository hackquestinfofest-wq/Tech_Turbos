"use client";
import { useLocale, useTranslations } from "next-intl";
import { registerServiceWorker } from "@/lib/sw";
import { useEffect } from "react";
import { ChevronLeft, MapPinned, Phone, Siren, TriangleAlert } from "@/components/icons";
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
  const tNav = useTranslations("nav");
  const pathname = usePathname();
  const router = useRouter();
  const locale = useLocale();
  const control = pathname.startsWith("/control");
  const [largeRaw, setLargeRaw] = useLocalValue("sl-sim-large");
  const large = largeRaw === "1";
  const setLarge = (v: boolean) => setLargeRaw(v ? "1" : "0");
  // Install the service worker so every screen and the map pack work in airplane mode.
  useEffect(() => {
    registerServiceWorker();
  }, []);
  useEffect(() => {
    document.documentElement.style.fontSize = large ? "118.75%" : "";
    return () => {
      document.documentElement.style.fontSize = "";
    };
  }, [large]);

  return (
    <div className="sim flex min-h-dvh flex-col text-body">
      <header className="sticky top-0 z-30 bg-grad-brand pt-[env(safe-area-inset-top)] text-background shadow-glow">
        <div className={cn("mx-auto flex items-center gap-1.5 px-3 py-2.5", control ? "max-w-[1400px]" : "max-w-[640px]")}>
        <Link
          href="/"
          className="flex min-h-12 shrink-0 items-center gap-1 rounded-full border border-background/30 bg-background/15 pr-3 pl-2 text-base font-semibold"
        >
          <ChevronLeft aria-hidden className="size-5" />
          <AppLogo className="hidden size-7 rounded-full bg-background min-[420px]:block" />
          {tNav("home")}
        </Link>
        <span className="hidden truncate rounded-full border border-background/30 bg-background/15 px-3 py-1 text-base font-semibold backdrop-blur min-[440px]:inline">{control ? t("controlBadge") : t("simBadge")}</span>
        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            aria-pressed={large}
            onClick={() => setLarge(!large)}
            className={cn("min-h-12 min-w-12 rounded-full border border-background/30 px-3 text-base font-semibold transition-colors", large ? "bg-background text-deep" : "bg-background/15")}
          >
            <span aria-hidden>Aa</span>
            <span className="sr-only">{t("largeText")}</span>
          </button>
          <label className="sr-only" htmlFor="sim-lang">{t("language")}</label>
          <select
            id="sim-lang"
            value={locale}
            onChange={(e) => router.replace(pathname, { locale: e.target.value })}
            className="min-h-12 rounded-full border border-background/30 bg-background/15 px-2 text-base font-semibold text-background [&>option]:text-ink"
          >
            {routing.locales.map((l) => (
              <option key={l} value={l}>{LANG[l] ?? l}</option>
            ))}
          </select>
          <a href="tel:112" className="flex min-h-12 items-center gap-1 rounded-full bg-status-blocked px-3 text-base font-bold text-background shadow-md ring-2 ring-background/70">
            <Phone aria-hidden className="size-5" />
            112
          </a>
        </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} className={cn("mx-auto flex w-full flex-1 flex-col gap-4 px-3 pt-3 outline-none", control ? "max-w-[1400px] pb-6" : "max-w-[640px] pb-[calc(7.5rem+env(safe-area-inset-bottom))]")}>
        {children}
      </main>
      {!control && (
        <nav aria-label={t("nav")} className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <ul className="mx-auto grid max-w-[640px] grid-cols-3 gap-1 rounded-[28px] border border-line bg-background/90 p-1.5 shadow-[0_12px_40px_-12px_rgb(13_71_161_/_0.35)] backdrop-blur-xl">
            {TABS.map(({ href, key, icon: Icon }) => {
              const active = pathname.startsWith(href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-[22px] transition-all",
                      active ? "bg-grad-brand text-background shadow-glow" : "text-ink-muted hover:bg-state-hover",
                    )}
                  >
                    <Icon aria-hidden filled={active} className="size-6" />
                    <span className={cn("max-w-full px-1 text-center text-base leading-tight", active && "font-semibold")}>{t(key)}</span>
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
