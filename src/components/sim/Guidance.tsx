"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Square, Volume2, VolumeX } from "@/components/icons";
import { kmBetween } from "@/lib/geo";
import type { LatLng } from "@/lib/sim/pack";
import type { Route } from "@/lib/sim/route";
import { usePractice } from "@/lib/sim/hooks";
import { useFormat } from "./RoutePanel";

const VOICE: Record<string, string> = { en: "en-IN", hi: "hi-IN", mr: "mr-IN", kok: "hi-IN" };
const ARRIVED_M = 30;
/** Further than this from the step's end, the phone is not on this route: no distance, no auto-advance. */
const OFF_ROUTE_M = 3000;

/** A voice for the language if the phone has one, else any English voice, else the default. */
function speak(text: string, locale: string) {
  const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
  if (!synth) return;
  const want = VOICE[locale] ?? "en-IN";
  const voices = synth.getVoices();
  const voice = voices.find((v) => v.lang === want) ?? voices.find((v) => v.lang.startsWith(want.slice(0, 2))) ?? voices.find((v) => v.lang.startsWith("en"));
  const u = new SpeechSynthesisUtterance(text);
  u.lang = voice?.lang ?? want;
  if (voice) u.voice = voice;
  synth.cancel();
  synth.speak(u);
}

/**
 * Turn-by-turn guidance on screen, one step at a time. The next step comes up
 * by itself when the phone's GPS reaches the end of this one, or with "Next".
 * Each step is also read aloud when sound is on.
 */
export function Guidance({ route, step, setStep, onStop }: { route: Route; step: number; setStep: (n: number) => void; onStop: () => void }) {
  const t = useTranslations("sim");
  const locale = useLocale();
  const f = useFormat();
  const [sound, setSound] = useState(true);
  const [here, setHere] = useState<LatLng | null>(null);
  // In practice mode the route starts at the practice position, so the real GPS is not used.
  const [practice] = usePractice();
  const total = route.steps.length;
  const arrived = step >= total;
  const current = route.steps[Math.min(step, total - 1)];
  const turn = arrived || current.turn === "start" ? "" : `${t(`turn.${current.turn}`)}. `;
  const text = arrived
    ? t("guideEnd", { place: route.place.name })
    : turn + (current.road ? t("guideStep", { road: current.road, dist: f.dist(current.metres) }) : t("guideStepUnnamed", { dist: f.dist(current.metres) }));

  // Follow the phone's position while guiding.
  useEffect(() => {
    if (practice || !("geolocation" in navigator)) return;
    const id = navigator.geolocation.watchPosition((p) => setHere([p.coords.latitude, p.coords.longitude]), () => undefined, { enableHighAccuracy: true, maximumAge: 5000 });
    return () => navigator.geolocation.clearWatch(id);
  }, [practice]);

  const away = here && !arrived && !practice ? Math.round(kmBetween(here, current.at) * 1000) : null;
  const far = away !== null && away > OFF_ROUTE_M;
  const left = far ? null : away;
  useEffect(() => {
    if (left !== null && left <= ARRIVED_M) setStep(step + 1);
  }, [left, step, setStep]);

  useEffect(() => {
    if (sound) speak(step === 0 ? `${t("guideStart", { place: route.place.name, time: f.time(route.seconds) })}. ${text}` : text, locale);
    // Speak once per step, not on every re-render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, sound]);
  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  return (
    <section aria-live="polite" aria-label={t("guideTitle")} className="flex flex-col gap-3 rounded-3xl bg-deep p-4 text-background" data-testid="guidance">
      <p className="text-base">{arrived ? t("guideDone") : t("guideStepOf", { n: step + 1, total })}</p>
      <p className="font-display text-2xl leading-snug font-bold" data-testid="guidance-step">{text}</p>
      {left !== null && <p className="text-base">{t("guideLeft", { dist: f.dist(left) })}</p>}
      {far && <p className="text-base">{t("guideFar")}</p>}
      {!arrived && step + 1 < total && (
        <p className="text-base opacity-90">
          {t("guideThen", { road: `${t(`turn.${route.steps[step + 1].turn}`)}, ${route.steps[step + 1].road || t("guideUnnamedRoad")}` })}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0} className="flex min-h-12 items-center gap-1 rounded-full bg-background/15 px-4 text-base font-semibold disabled:opacity-40">
          <ChevronLeft aria-hidden className="size-5" /> {t("guidePrev")}
        </button>
        <button type="button" onClick={() => setStep(Math.min(total, step + 1))} disabled={arrived} className="flex min-h-12 items-center gap-1 rounded-full bg-background px-4 text-base font-semibold text-deep disabled:opacity-40" data-testid="guidance-next">
          {t("guideNext")} <ChevronRight aria-hidden className="size-5" />
        </button>
        <button type="button" aria-pressed={sound} onClick={() => setSound(!sound)} className="flex min-h-12 items-center gap-1 rounded-full bg-background/15 px-4 text-base font-semibold">
          {sound ? <Volume2 aria-hidden className="size-5" /> : <VolumeX aria-hidden className="size-5" />} {sound ? t("guideSoundOn") : t("guideSoundOff")}
        </button>
        <button type="button" onClick={onStop} className="flex min-h-12 items-center gap-1 rounded-full bg-background/15 px-4 text-base font-semibold">
          <Square aria-hidden className="size-5" /> {t("stopGuidance")}
        </button>
      </div>
    </section>
  );
}
