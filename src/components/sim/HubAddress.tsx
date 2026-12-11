"use client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { getHubAddress, setHubAddress, type Hub } from "@/lib/sim/hub";

/**
 * Lets a phone reach the hub on the laptop over Wi-Fi: type the laptop's address
 * (shown in the terminal running `npm run hub`). Saved on this phone.
 */
export function HubAddress({ hub }: { hub: Hub | null }) {
  const t = useTranslations("sim");
  const [value, setValue] = useState(() => (typeof window === "undefined" ? "" : getHubAddress().replace(/^http:\/\//, "")));
  const [tried, setTried] = useState(false);
  const connected = hub?.kind === "server";

  return (
    <form
      className="flex flex-col gap-2 rounded-3xl border border-line p-4"
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        setHubAddress(value);
      }}
    >
      <label htmlFor="hub-address" className="text-base font-semibold text-ink">{t("hubAddress")}</label>
      <p className="text-base text-ink-muted">{t("hubAddressHelp")}</p>
      <div className="flex gap-2">
        <input
          id="hub-address"
          inputMode="url"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder="192.168.0.109:8080"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="min-h-12 min-w-0 flex-1 rounded-full border border-line bg-background px-4 text-base"
        />
        <button type="submit" className="min-h-12 shrink-0 rounded-full bg-brand px-5 text-base font-semibold text-background">
          {t("hubConnect")}
        </button>
      </div>
      {tried && hub && (
        <p role="status" className={connected ? "text-base font-semibold text-status-open" : "text-base font-semibold text-status-blocked"}>
          {connected ? t("hubConnected") : t("hubNotReached")}
        </p>
      )}
    </form>
  );
}
