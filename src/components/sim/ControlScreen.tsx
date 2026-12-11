"use client";
import { useTranslations } from "next-intl";
import { HubAddress } from "./HubAddress";
import { useEffect, useMemo, useState } from "react";
import { Send } from "@/components/icons";
import { useHub, useNow, usePack } from "@/lib/sim/hooks";
import type { HubRecord } from "@/lib/sim/hub";
import type { LatLng } from "@/lib/sim/pack";
import { decodePacket, decodeReply, encodeReply, priority } from "@/lib/sim/packet";
import { findRoutes } from "@/lib/sim/route";
import { SAMPLE_ZONES } from "@/lib/sim/zones";
import { LazyOfflineMap } from "./LazyOfflineMap";
import { useFormat } from "./RoutePanel";
import { SosQueue, type QueueItem } from "./SosQueue";
import { clock } from "./time";

const stamp = () => Date.now();

/** Control room (NDRF / district): incoming SOS by priority, map, and a reply with roads to safe places. */
export function ControlScreen() {
  const t = useTranslations("sim");
  const f = useFormat();
  const now = useNow(5000);
  const hub = useHub();
  const pack = usePack();
  const [rows, setRows] = useState<HubRecord[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [sendFailed, setSendFailed] = useState(false);

  useEffect(() => {
    if (!hub) return;
    const load = () =>
      hub.list().then(
        (r) => (setRows(r), setError(false)),
        () => setError(true),
      );
    void load();
    const id = setInterval(load, 3000);
    window.addEventListener("storage", load);
    return () => (clearInterval(id), window.removeEventListener("storage", load));
  }, [hub]);

  const items: QueueItem[] = useMemo(
    () =>
      rows
        .map((r) => ({ record: r, sos: decodePacket(r.packet) }))
        .filter((x): x is QueueItem => x.sos !== null)
        // Waiting for roads first, most urgent on top; answered ones below, newest first.
        .sort((a, b) =>
          !a.record.reply !== !b.record.reply
            ? a.record.reply ? 1 : -1
            : a.record.reply
              ? b.sos.at - a.sos.at
              : priority(b.sos, now) - priority(a.sos, now),
        ),
    [rows, now],
  );
  const current = items.find((i) => i.sos.id === selected) ?? null;
  const at: LatLng | null = current ? [current.sos.lat, current.sos.lon] : null;

  const routes = useMemo(() => {
    if (pack.status !== "ready" || !at) return [];
    return findRoutes(pack.pack.graph, at, pack.pack.places, pack.blocked, SAMPLE_ZONES, { mode: "foot", limit: 3, maxSeconds: 24 * 3600 });
    // at is rebuilt each render from the selected packet: depend on its values
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pack, at?.[0], at?.[1]]);

  const lines = useMemo(() => routes.map((r, i) => ({ points: r.points, main: i === 0 })), [routes]);
  const pins = useMemo(
    () => [
      ...items.map((i) => ({ at: [i.sos.lat, i.sos.lon] as LatLng, label: `SOS ${i.sos.id}`, kind: "sos" as const, selected: i.sos.id === selected, onClick: () => setSelected(i.sos.id) })),
      ...routes.map((r) => ({ at: [r.place.lat, r.place.lon] as LatLng, label: r.place.name, kind: "place" as const })),
    ],
    [items, routes, selected],
  );
  const center: LatLng = at ?? (items[0] ? [items[0].sos.lat, items[0].sos.lon] : [15.45, 74.0]);
  const replied = current?.record.reply ? decodeReply(current.record.reply) : null;

  const sendReply = async () => {
    if (!hub || !current || !routes.length) return;
    try {
      await hub.reply(current.sos.id, encodeReply(current.sos.id, routes.map((r) => r.place.id), stamp()));
      setSendFailed(false);
      setRows(await hub.list());
    } catch {
      setSendFailed(true);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-3xl font-bold text-ink">{t("controlTitle")}</h1>
      <p className="text-base">{hub?.kind === "server" ? t("hubServer") : t("hubLocal")}</p>
      {hub?.kind !== "server" && <HubAddress hub={hub} />}
      {error && <p role="alert" className="rounded-2xl bg-status-unverified/15 p-3 text-base font-semibold text-ink">{t("hubLost")}</p>}
      <div className="grid gap-4 lg:grid-cols-[minmax(320px,420px)_1fr]">
        <SosQueue items={items} selected={selected} onSelect={setSelected} now={now} />
        <div className="flex flex-col gap-3">
          {pack.status === "ready" && (
            <div className="h-[60dvh] min-h-80 overflow-hidden rounded-3xl border border-line">
              <LazyOfflineMap pack={pack.pack} center={center} zoom={at ? 14 : 10} zones={SAMPLE_ZONES} routes={lines} pins={pins} label={t("controlMap")} className="h-full w-full" />
            </div>
          )}
          {current && (
            <section aria-labelledby="reply-head" className="rounded-3xl border border-line p-4" data-testid="control-routes">
              <h2 id="reply-head" className="text-xl font-bold text-ink">{t("roadsFor", { id: current.sos.id })}</h2>
              {routes.length ? (
                <ol className="mt-2 flex flex-col gap-1 text-base">
                  {routes.map((r) => (
                    <li key={r.place.id}>
                      <span className="font-semibold text-ink">{r.place.name}</span> ({t(`kind.${r.place.kind}`)}): {f.time(r.seconds)} {t("onFoot")}, {f.dist(r.metres)}
                      {r.floodWarning && <span className="font-semibold text-status-blocked"> · {t("floodWarningShort")}</span>}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-2 text-base font-semibold text-status-blocked">{t("controlNoRoad")}</p>
              )}
              <button
                type="button"
                disabled={!routes.length}
                onClick={() => void sendReply()}
                className="mt-3 flex min-h-12 items-center gap-2 rounded-full bg-brand px-6 text-lg font-semibold text-background disabled:opacity-50"
              >
                <Send aria-hidden className="size-5" />
                {t("sendRoads")}
              </button>
              {sendFailed && <p role="alert" className="mt-2 text-base font-semibold text-status-blocked">{t("sendFailed")}</p>}
              {replied && <p className="mt-2 text-base text-status-open" data-testid="reply-sent">{t("replySent", { time: clock(replied.at) })}</p>}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
