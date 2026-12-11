"use client";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { MessageSquareText } from "@/components/icons";
import type { Pack } from "@/lib/sim/pack";
import { decodePacket, decodeReply } from "@/lib/sim/packet";
import { findRoutes } from "@/lib/sim/route";
import { SAMPLE_ZONES } from "@/lib/sim/zones";
import { RoutePanel } from "./RoutePanel";
import { relative } from "./time";

/**
 * The control room's reply names up to 3 safe places. The phone works out the
 * roads to them itself, on its own stored map, avoiding every danger zone.
 */
export function ControlReply({ reply, packet, pack, blocked, now }: { reply: string; packet: string; pack: Pack; blocked: Uint8Array; now: number }) {
  const t = useTranslations("sim");
  const r = decodeReply(reply);
  const sos = decodePacket(packet);
  const routes = useMemo(() => {
    if (!r || !sos) return [];
    return findRoutes(pack.graph, [sos.lat, sos.lon], pack.places, blocked, SAMPLE_ZONES, { mode: "foot", limit: 3, only: r.placeIds, maxSeconds: 24 * 3600 });
    // reply and packet are plain strings: recompute only when they change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reply, packet, pack, blocked]);
  if (!r || !sos) return null;
  return (
    <section aria-labelledby="reply-title" className="flex flex-col gap-3 rounded-3xl border-2 border-brand bg-active p-4" data-testid="control-reply">
      <h2 id="reply-title" className="flex items-center gap-2 text-xl font-bold text-deep">
        <MessageSquareText aria-hidden className="size-6" />
        {t("replyTitle")}
      </h2>
      <p className="text-base text-ink">{t("replyBody", { when: relative(t, r.at, now) })}</p>
      {routes.length ? (
        <RoutePanel pack={pack} from={[sos.lat, sos.lon]} routes={routes} mapLabel={t("replyMap")} />
      ) : (
        <p className="text-base font-semibold text-status-blocked">{t("replyNoRoad")}</p>
      )}
    </section>
  );
}
