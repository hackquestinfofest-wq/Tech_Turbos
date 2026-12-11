"use client";
import { useEffect, useMemo, useState } from "react";
import { useHub, useLocalValue } from "./hooks";
import { SENT_KEY, parseSent } from "./sos-store";

/**
 * The control room's reply to this phone's last SOS, checked every 5 seconds.
 * Used outside the SOS screen too, so the person hears about it wherever they are.
 */
export function useControlReply(): { reply: string | null; sentId: string | null } {
  const hub = useHub();
  const [sentRaw] = useLocalValue(SENT_KEY);
  const sent = useMemo(() => parseSent(sentRaw), [sentRaw]);
  const [found, setFound] = useState<{ id: string; reply: string } | null>(null);
  const id = sent?.channel ? sent.id : null;

  useEffect(() => {
    if (!hub || !id) return;
    let stop = false;
    const tick = async () => {
      try {
        const r = await hub.replyFor(id);
        if (!stop && r) setFound({ id, reply: r });
      } catch {
        /* hub out of reach: try again next tick */
      }
    };
    void tick();
    const timer = setInterval(tick, 5000);
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, [hub, id]);

  return { reply: found && found.id === id ? found.reply : null, sentId: id };
}
