"use client";
import { CircleCheck, CircleHelp, CircleX } from "@/components/icons";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { RoadSnippet } from "@/components/admin/RoadSnippet";
import { ErrorMessage } from "@/components/common/ErrorMessage";
import { StatusPill } from "@/components/common/StatusPill";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useRelativeTime } from "@/hooks/useRelativeTime";
import { servicesCutBy, type RoadQueueItem } from "@/lib/admin";
import { submitVerification } from "@/lib/data/actions";
import { useAppState } from "@/lib/data/store";
import { handleError, type UserErrorKind } from "@/lib/errors";
import type { Verification } from "@/lib/types";

/** One road to check: map snippet, photo, three answers and an optional note. */
export function VerifyCard({ item, onAnswered }: { item: RoadQueueItem; onAnswered: (outcome: Verification["outcome"]) => void }) {
  const t = useTranslations();
  const ago = useRelativeTime();
  const facilities = useAppState((s) => s.snapshot.facilities);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<UserErrorKind | null>(null);
  const { road, derived, reports } = item;
  const services = servicesCutBy(road, facilities);
  const photo = reports.find((r) => r.photo)?.photo;
  const oldest = reports.length ? Math.min(...reports.map((r) => r.clientTimestamp)) : derived.lastCheckedAt;
  const noteId = `note-${road.id}`;

  async function answer(outcome: Verification["outcome"]) {
    setBusy(true);
    setError(null);
    try {
      await submitVerification(road.id, outcome, note.trim());
      setNote("");
      onAnswered(outcome);
    } catch (e) {
      setError(handleError(e, "sendFailed", { roadId: road.id }));
    } finally {
      setBusy(false);
    }
  }

  return (
    <article aria-labelledby={`road-${road.id}`} className="card flex flex-col gap-4 p-5" data-testid="verify-card">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id={`road-${road.id}`} className="text-xl font-semibold">{road.name}</h2>
          <p className="text-base text-ink-muted">
            {t("volunteer.reports", { count: reports.length })}
            {oldest ? ` · ${t("volunteer.waiting", { time: ago(oldest) })}` : ""}
          </p>
        </div>
        <StatusPill status={derived.status} />
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        <RoadSnippet geometry={road.geometry} status={derived.status} from={road.from} to={road.to} label={t("volunteer.mapSnippet", { road: road.name })} />
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- data URL taken on the phone
          <img src={photo} alt={t("volunteer.photoAlt", { road: road.name })} className="h-full max-h-40 w-full rounded-2xl object-cover" />
        ) : (
          <p className="flex items-center rounded-2xl border border-dashed border-line px-4 py-3 text-base text-ink-muted">{t("volunteer.noPhoto")}</p>
        )}
      </div>

      {services.length > 0 && (
        <p className="text-base text-ink">
          <span className="font-semibold">{t("services.affected")}</span> {services.map((f) => f.name).join(", ")}
        </p>
      )}

      {reports.some((r) => r.note) && (
        <ul className="flex flex-col gap-1 rounded-2xl bg-surface p-3 text-base text-ink">
          {reports.filter((r) => r.note).slice(0, 2).map((r) => (
            <li key={r.id}>“{r.note}”</li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor={noteId} className="text-base font-medium text-ink">{t("volunteer.noteLabel")}</label>
        <Textarea id={noteId} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} className="min-h-12" />
      </div>

      {error && <ErrorMessage kind={error} onRetry={() => setError(null)} />}

      <div className="grid gap-2 sm:grid-cols-3">
        <Button disabled={busy} onClick={() => answer("open")} className="h-auto max-w-full shrink bg-status-open py-2 whitespace-normal hover:bg-status-open">
          <CircleCheck aria-hidden className="size-5" />
          {t("volunteer.confirmOpen")}
        </Button>
        <Button disabled={busy} variant="destructive" className="h-auto max-w-full shrink py-2 whitespace-normal" onClick={() => answer("blocked")}>
          <CircleX aria-hidden className="size-5" />
          {t("volunteer.stillBlocked")}
        </Button>
        <Button disabled={busy} variant="outline" className="h-auto max-w-full shrink py-2 whitespace-normal" onClick={() => answer("unable")}>
          <CircleHelp aria-hidden className="size-5" />
          {t("volunteer.unableToCheck")}
        </Button>
      </div>
    </article>
  );
}
