"use client";
import { useTranslations } from "next-intl";
import { CircleCheck, Clock, Waypoints as Radio } from "@/components/icons";
import { relative } from "./time";
import type { SentState } from "@/lib/sim/sos-store";

/** Which channel carried the SOS, or that it is still waiting on the phone. */
export function SosStatus({ sent, now }: { sent: SentState; now: number }) {
  const t = useTranslations("sim");
  const ok = sent.channel !== null;
  return (
    <section aria-labelledby="sos-status" className="rounded-3xl border border-line bg-background p-4" data-testid="sos-status">
      <h2 id="sos-status" className="flex items-center gap-2 text-xl font-bold text-ink">
        {ok ? <CircleCheck aria-hidden className="size-6 text-status-open" /> : <Clock aria-hidden className="size-6 text-status-unverified" />}
        {ok ? t("sentVia", { channel: t(`channel.${sent.channel}`) }) : t("savedOnPhone")}
      </h2>
      <p className="mt-1 text-base">
        {ok ? t("sentAt", { when: relative(t, sent.sentAt!, now) }) : t("savedHint")}
      </p>
      <p className="mt-1 text-base text-ink-muted">{t("sosRef", { id: sent.id })}</p>
      <ul className="mt-3 flex flex-col gap-1.5" aria-label={t("channelsTried")}>
        {sent.tried.map((c) => (
          <li key={c.id} className="flex items-start gap-2 text-base">
            <Radio aria-hidden className="mt-0.5 size-5 shrink-0 text-brand" />
            <span>
              <span className="font-semibold text-ink">{t(`channel.${c.id}`)}:</span> {t(`state.${c.state}`)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
