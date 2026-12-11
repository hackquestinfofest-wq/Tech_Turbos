"use client";
import { useTranslations } from "next-intl";
import type { HubRecord } from "@/lib/sim/hub";
import type { SosPacket } from "@/lib/sim/packet";
import { cn } from "@/lib/utils";
import { clock, relative } from "./time";

export interface QueueItem {
  record: HubRecord;
  sos: SosPacket;
}

const MODE_STYLE = { S: "bg-status-blocked text-background", D: "bg-brand text-background", T: "bg-surface-container text-ink" } as const;

/** Incoming SOS packets, highest priority first. */
export function SosQueue({ items, selected, onSelect, now }: { items: QueueItem[]; selected: string | null; onSelect: (id: string) => void; now: number }) {
  const t = useTranslations("sim");
  return (
    <section aria-labelledby="queue-title" className="flex flex-col gap-2">
      <h2 id="queue-title" className="text-xl font-bold text-ink">{t("queueTitle", { n: items.length })}</h2>
      {!items.length && <p className="rounded-2xl border border-line p-4 text-base">{t("queueEmpty")}</p>}
      <ol className="flex flex-col gap-2" data-testid="sos-queue">
        {items.map(({ record, sos }) => (
          <li key={sos.id}>
            <button
              type="button"
              aria-pressed={selected === sos.id}
              onClick={() => onSelect(sos.id)}
              className={cn("flex w-full flex-col gap-1 rounded-2xl border p-3 text-left text-base", selected === sos.id ? "border-brand bg-active" : "border-line bg-background")}
            >
              <span className="flex flex-wrap items-center gap-2">
                <span className="text-lg font-bold text-ink">SOS {sos.id}</span>
                <span className={cn("rounded-full px-2 py-0.5 text-base font-semibold", MODE_STYLE[sos.mode])}>{t(`packetMode.${sos.mode}`)}</span>
                {sos.injured && <span className="rounded-full bg-status-blocked px-2 py-0.5 text-base font-semibold text-background">{t("injuredTag")}</span>}
              </span>
              <span className="font-semibold text-ink">{sos.lat.toFixed(6)}, {sos.lon.toFixed(6)} (±{sos.accuracyM} m)</span>
              <span>{t("queuePeople", { n: sos.people })} · {t("queueBattery", { b: sos.battery == null ? "–" : `${Math.round(sos.battery * 100)}%` })}</span>
              <span className="text-ink-muted">
                {t("queueSent", { time: clock(sos.at), ago: relative(t, sos.at, now) })} · {t(`channel.${record.channel}`)}
              </span>
              {record.reply && <span className="font-semibold text-status-open">{t("queueReplied")}</span>}
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
