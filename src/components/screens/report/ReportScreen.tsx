"use client";
import { ArrowLeft, CircleCheck, CircleX, ShieldCheck, TriangleAlert } from "@/components/icons";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Suspense, useState } from "react";
import { ErrorMessage } from "@/components/common/ErrorMessage";
import { PageHeader } from "@/components/common/PageHeader";
import { WhenReady } from "@/components/common/ScreenSkeleton";
import { Button } from "@/components/ui/button";
import { submitReport } from "@/lib/data/actions";
import { useAppState } from "@/lib/data/store";
import { handleError, type UserErrorKind } from "@/lib/errors";
import { CONDITIONS, type LatLng, type ReportedStatus, type Road, type RoadCondition } from "@/lib/types";
import { ReportSuccess } from "./ReportSuccess";
import { StepExtras, type Extras } from "./StepExtras";
import { StepRoad } from "./StepRoad";

export function ReportScreen() {
  return (
    <WhenReady cards={1}>
      <Suspense>
        <ReportFlow />
      </Suspense>
    </WhenReady>
  );
}

/** 3 steps: road → blocked/open → optional photo/voice → send. */
function ReportFlow() {
  const t = useTranslations();
  const params = useSearchParams();
  const roads = useAppState((s) => s.snapshot.roads);
  const preset = roads.find((r) => r.id === params.get("road")) ?? null;
  const [road, setRoad] = useState<Road | null>(preset);
  const [gps, setGps] = useState<LatLng | undefined>();
  const [condition, setCondition] = useState<RoadCondition | null>(null);
  const status: ReportedStatus | null = condition ? (condition === "open" ? "open" : "blocked") : null;
  const [extras, setExtras] = useState<Extras>({});
  const [sentId, setSentId] = useState<string | null>(null);
  const [error, setError] = useState<UserErrorKind | null>(null);
  const [sending, setSending] = useState(false);
  const step = !road ? 1 : !status ? 2 : 3;

  function reset() {
    setRoad(null);
    setCondition(null);
    setExtras({});
    setGps(undefined);
    setSentId(null);
  }

  async function send() {
    if (!road || !status) return;
    setSending(true);
    setError(null);
    try {
      const report = await submitReport({ roadId: road.id, villageId: road.villageId, status, condition: condition ?? undefined, gps, ...extras, note: extras.note?.trim() || undefined });
      setSentId(report.id);
    } catch (e) {
      setError(handleError(e, "generic", { where: "submitReport" }));
    } finally {
      setSending(false);
    }
  }

  if (sentId) return <ReportSuccess reportId={sentId} onAnother={reset} />;

  const back = () => (step === 3 ? setCondition(null) : setRoad(null));
  const titles = { 1: t("report.step1Title"), 2: t("report.step2Title"), 3: t("report.step3Title") };

  return (
    <>
      <PageHeader title={t("report.title")} />
      <section aria-labelledby="step-title" className="flex flex-col gap-5 card p-5 md:p-6">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2" aria-hidden>
            {[1, 2, 3].map((n) => (
              <span key={n} className={`h-1.5 flex-1 rounded-full ${n <= step ? "bg-brand" : "bg-surface-container"}`} />
            ))}
          </div>
          <p data-testid="safety-line" className="flex items-start gap-2 rounded-2xl bg-brand-light px-4 py-3 text-base font-medium text-ink">
            <ShieldCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-brand" />
            {t("report.safetyLine")}
          </p>
          <p className="text-base text-ink-muted">{t("report.step", { current: step, total: 3 })}</p>
          <div className="flex items-center gap-2">
            {step > 1 && (
              <Button variant="ghost" size="icon" onClick={back} aria-label={t("common.back")}>
                <ArrowLeft aria-hidden className="size-6" />
              </Button>
            )}
            <h2 id="step-title" className="text-[1.375rem] leading-tight text-ink">{titles[step as 1 | 2 | 3]}</h2>
          </div>
          {road && step > 1 && <p className="text-base text-ink">{t("report.chosenRoad", { road: road.name })}</p>}
        </div>

        {step === 1 && (
          <StepRoad
            roads={roads}
            onPick={(r, here) => {
              setRoad(r);
              setGps(here);
            }}
          />
        )}

        {step === 2 && (
          <div className="grid gap-3 sm:grid-cols-2">
            {CONDITIONS.map((c) => (
              <ChoiceButton
                key={c}
                icon={c === "open" ? CircleCheck : c === "blocked" ? CircleX : TriangleAlert}
                iconClass={c === "open" ? "text-status-open" : "text-status-blocked"}
                label={t(`report.condition.${c}`)}
                onClick={() => setCondition(c)}
              />
            ))}
          </div>
        )}

        {step === 3 && (
          <>
            <StepExtras value={extras} onChange={setExtras} />
            {error && <ErrorMessage kind={error} />}
            <Button size="lg" onClick={send} disabled={sending} className="self-stretch sm:self-start">
              {t("report.submit")}
            </Button>
          </>
        )}
      </section>
    </>
  );
}

function ChoiceButton({ icon: Icon, iconClass, label, onClick }: { icon: typeof CircleX; iconClass: string; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-24 items-center gap-4 card px-6 text-left text-xl font-medium text-ink transition-shadow hover:shadow-elev-1 active:bg-surface-container"
    >
      <Icon aria-hidden className={`size-10 shrink-0 ${iconClass}`} />
      {label}
    </button>
  );
}
