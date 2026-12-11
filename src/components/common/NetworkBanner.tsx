"use client";
import { MessageSquareText, Wifi, WifiOff } from "@/components/icons";
import { useTranslations } from "next-intl";
import { useNetworkState, type NetworkState } from "@/lib/network";
import { cn } from "@/lib/utils";

const ICON = { online: Wifi, offline: WifiOff, sms: MessageSquareText };

export function NetworkBanner({ state: forced }: { state?: NetworkState }) {
  const t = useTranslations("network");
  const live = useNetworkState();
  const state = forced ?? live;
  const Icon = ICON[state];
  return (
    <div
      role="status"
      aria-live="polite"
      data-network={state}
      className={cn(
        "flex items-center gap-3 rounded-full border px-5 py-3 text-base font-medium",
        state === "online" ? "border-line bg-background text-ink" : "border-transparent bg-brand text-background shadow-glow",
      )}
    >
      <Icon aria-hidden className={cn("size-5 shrink-0", state === "online" && "text-status-open")} />
      <span>{t(`${state}Banner`)}</span>
    </div>
  );
}

/** Compact version for the top app bar. */
export function NetworkPill({ state: forced }: { state?: NetworkState }) {
  const t = useTranslations("network");
  const live = useNetworkState();
  const state = forced ?? live;
  const Icon = ICON[state];
  return (
    <span
      data-network={state}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-base font-medium whitespace-nowrap",
        state === "online" ? "border-line bg-background text-ink" : "border-transparent bg-brand text-background",
      )}
    >
      <Icon aria-hidden className={cn("size-4", state === "online" && "text-status-open")} />
      <span className="sr-only">{t("label")}: </span>
      {t(state)}
    </span>
  );
}
