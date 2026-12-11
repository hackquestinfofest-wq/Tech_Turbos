"use client";
import { useTranslations } from "next-intl";
import { HubAddress } from "./HubAddress";
import { useCallback, useEffect, useMemo, useState } from "react";
import { LocateFixed } from "@/components/icons";
import { Switch } from "@/components/ui/switch";
import { retrySaved, saveOnPhone, sendThroughChannels, simulatedChannels } from "@/lib/sim/channels";
import { useHub, useLocalValue, useNow, usePack, usePosition, usePractice } from "@/lib/sim/hooks";
import { encodePacket, shortId } from "@/lib/sim/packet";
import { SENT_KEY, batteryLevel, deviceId, parseSent, type SentState } from "@/lib/sim/sos-store";
import { ControlReply } from "./ControlReply";
import { DataAge } from "./DataAge";
import { HoldButton } from "./HoldButton";
import { SosStatus } from "./SosStatus";
import { relative } from "./time";

/** SOS: hold 3 seconds, send position and people count through the first channel that works. */
export function SosScreen() {
  const t = useTranslations("sim");
  const now = useNow(5000);
  const hub = useHub();
  const pack = usePack();
  const [practice, setPractice] = usePractice();
  const { fix, denied } = usePosition(practice);
  const [people, setPeople] = useState(1);
  const [injured, setInjured] = useState(false);
  const [sentRaw, setSentRaw] = useLocalValue(SENT_KEY);
  const sent = useMemo(() => parseSent(sentRaw), [sentRaw]);
  const [reply, setReply] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const channels = useMemo(() => simulatedChannels(async () => hub), [hub]);

  // An SOS sent before the phone found the hub (saved on the phone only) goes to the hub once it is reachable.
  const sentPacket = sent?.packet;
  useEffect(() => {
    if (hub?.kind !== "server" || !sentPacket) return;
    const id = sentPacket.split("|")[2];
    void hub
      .list()
      .then((all) => (all.some((r) => r.packet.split("|")[2] === id) ? undefined : hub.postSos(sentPacket, "lora")))
      .catch(() => undefined);
  }, [hub, sentPacket]);

  // Keep retrying a saved SOS, and check for the control room's reply.
  useEffect(() => {
    if (!hub || !sent) return;
    const tick = async () => {
      if (!sent.channel) {
        const out = await retrySaved(channels);
        const mine = out.find((o) => o.packet === sent.packet);
        if (mine) {
          const next = { ...sent, channel: mine.channel, sentAt: Date.now() };
          setSentRaw(JSON.stringify(next));
        }
        return;
      }
      try {
        setReply(await hub.replyFor(sent.id));
      } catch {
        /* hub out of reach: try again next tick */
      }
    };
    void tick();
    const id = setInterval(tick, 5000);
    return () => clearInterval(id);
  }, [hub, sent, channels, setSentRaw]);

  const send = useCallback(async () => {
    setError(null);
    if (!fix) return setError(t("noFixError"));
    const id = shortId();
    const packet = encodePacket({
      mode: practice ? "T" : "D",
      id,
      lat: fix.at[0],
      lon: fix.at[1],
      accuracyM: fix.accuracyM,
      at: Date.now(),
      people,
      injured,
      battery: await batteryLevel(),
      device: deviceId(),
    });
    const r = await sendThroughChannels(packet, channels);
    if (!r.channel) saveOnPhone(packet);
    const next: SentState = { id, packet, channel: r.channel, tried: r.tried, createdAt: Date.now(), sentAt: r.channel ? Date.now() : null };
    setReply(null);
    setSentRaw(JSON.stringify(next));
  }, [fix, practice, people, injured, channels, t, setSentRaw]);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-3xl font-bold text-ink">{t("sosTitle")}</h1>
      <DataAge pack={pack} now={now} />
      {/* The answer comes first: once the control room replies, its roads are the top of the screen. */}
      {sent && reply && pack.status === "ready" && <ControlReply reply={reply} packet={sent.packet} pack={pack.pack} blocked={pack.blocked} now={now} />}
      {sent && <SosStatus sent={sent} now={now} />}
      {sent?.channel && !reply && <p className="rounded-2xl bg-active p-3 text-base text-deep" data-testid="waiting-reply">{t("waitingReply")}</p>}
      <p className="text-base text-ink">{t("sosIntro")}</p>

      <HoldButton onFire={() => void send()} label={t("holdLabel")} holdingLabel={(s) => t("holding", { s })} />
      {error && <p role="alert" className="rounded-2xl bg-status-blocked/10 p-3 text-base font-semibold text-status-blocked">{error}</p>}

      <section aria-label={t("position")} className="flex items-start gap-2 rounded-3xl border border-line p-4 text-base" data-testid="gps">
        <LocateFixed aria-hidden className="mt-0.5 size-6 shrink-0 text-brand" />
        {fix ? (
          <span>
            <span className="font-semibold text-ink">{fix.at[0].toFixed(6)}, {fix.at[1].toFixed(6)}</span>
            <br />
            {fix.stale ? t("lastKnown", { when: relative(t, fix.time, now) }) : t("accuracy", { m: Math.round(fix.accuracyM) })}
            {fix.practice && <span className="font-semibold text-deep"> · {t("practicePosition")}</span>}
          </span>
        ) : (
          <span className="flex flex-col gap-2">
            <span>{denied ? t("noGps") : t("findingGps")}</span>
            <span className="text-ink-muted">{t("allowLocation")}</span>
            <button type="button" onClick={() => setPractice(true)} className="min-h-12 self-start rounded-full bg-active px-4 font-semibold text-deep" data-testid="use-practice">
              {t("usePractice")}
            </button>
          </span>
        )}
      </section>

      <section aria-labelledby="people-label" className="flex items-center justify-between gap-3 rounded-3xl border border-line p-4">
        <span id="people-label" className="text-lg font-semibold text-ink">{t("people")}</span>
        <span className="flex items-center gap-3">
          <button type="button" aria-label={t("fewer")} onClick={() => setPeople(Math.max(1, people - 1))} className="size-14 rounded-full bg-active text-3xl font-bold text-deep">−</button>
          <output aria-live="polite" className="w-10 text-center text-3xl font-bold text-ink" data-testid="people">{people}</output>
          <button type="button" aria-label={t("more")} onClick={() => setPeople(Math.min(99, people + 1))} className="size-14 rounded-full bg-active text-3xl font-bold text-deep">+</button>
        </span>
      </section>

      <label className="flex min-h-12 items-center justify-between gap-3 rounded-3xl border border-line p-4 text-lg font-semibold text-ink">
        {t("injured")}
        <Switch checked={injured} onCheckedChange={setInjured} />
      </label>


      <section className="rounded-3xl border border-line p-4 text-base">
        <h2 className="text-lg font-semibold text-ink">{t("beaconTitle")}</h2>
        <p>{t("beaconStatus")}</p>
      </section>

      <label className="flex min-h-12 items-center justify-between gap-3 rounded-3xl border border-line p-4">
        <span>
          <span className="block text-lg font-semibold text-ink">{t("practice")}</span>
          <span className="text-base">{t("practiceHint")}</span>
        </span>
        <Switch checked={practice} onCheckedChange={setPractice} />
      </label>
      <p className="text-base text-ink-muted">{t("noPromise")}</p>
      {hub && hub.kind !== "server" && <HubAddress hub={hub} />}
    </div>
  );
}
