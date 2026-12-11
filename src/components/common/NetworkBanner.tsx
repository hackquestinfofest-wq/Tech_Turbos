"use client";
import { CircleCheck, Users, Wifi, WifiOff } from "@/components/icons";
import { useTranslations } from "next-intl";
import { useNetworkState, useSyncState, type SyncState } from "@/lib/network";
import { cn } from "@/lib/utils";

const ICON = { offline: WifiOff, village: Users, hub: CircleCheck };

/** Small "Online extra" chip, shown only when a connection exists. */
function OnlineExtra({ show }: { show: boolean }) {
  const t = useTranslations("network");
  if (!show) return null;
  return (
    <span data-testid="online-extra" className="inline-flex items-center gap-1 text-sm font-medium text-ink-muted">
      <Wifi aria-hidden className="size-4" />
      {t("onlineExtra")}
    </span>
  );
}

export function NetworkBanner({ state: forced, online: forcedOnline }: { state?: SyncState; online?: boolean }) {
  const t = useTranslations("network");
  const live = useSyncState();
  const network = useNetworkState();
  const state = forced ?? live;
  const online = forcedOnline ?? network === "online";
  const Icon = ICON[state];
  return (
    <div
      role="status"
      aria-live="polite"
      data-network={state}
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-1 rounded-3xl border px-5 py-3 text-base font-medium",
        state === "hub" ? "border-line bg-background text-ink" : "border-transparent bg-brand text-background shadow-glow",
      )}
    >
      <Icon aria-hidden className={cn("size-5 shrink-0", state === "hub" && "text-status-open")} />
      <span className="min-w-0 flex-1">{t(`${state}Banner`)}</span>
      {state === "hub" && <OnlineExtra show={online} />}
    </div>
  );
}

/** Compact version for the top app bar. */
export function NetworkPill({ state: forced }: { state?: SyncState }) {
  const t = useTranslations("network");
  const live = useSyncState();
  const state = forced ?? live;
  const Icon = ICON[state];
  return (
    <span
      data-network={state}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-base font-medium whitespace-nowrap",
        state === "hub" ? "border-line bg-background text-ink" : "border-transparent bg-brand text-background",
      )}
    >
      <Icon aria-hidden className={cn("size-4", state === "hub" && "text-status-open")} />
      <span className="sr-only">{t("label")}: {t(state)}</span>
      <span aria-hidden>{t(`${state}Short`)}</span>
    </span>
  );
}
