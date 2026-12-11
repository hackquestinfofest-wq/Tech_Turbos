"use client";
import { Camera, Mic, Square, Trash2 } from "@/components/icons";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { ErrorMessage } from "@/components/common/ErrorMessage";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { handleError, type UserErrorKind } from "@/lib/errors";
import { compressImage, startVoiceNote } from "@/lib/media";

export interface Extras {
  photo?: string;
  voiceNote?: string;
  note?: string;
}

/** Step 3: optional photo, voice note and text. */
export function StepExtras({ value, onChange }: { value: Extras; onChange: (v: Extras) => void }) {
  const t = useTranslations();
  const fileRef = useRef<HTMLInputElement>(null);
  const recorder = useRef<{ stop: () => Promise<string> } | null>(null);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState<UserErrorKind | null>(null);

  async function onPhoto(file?: File) {
    if (!file) return;
    try {
      onChange({ ...value, photo: await compressImage(file) });
    } catch (e) {
      setError(handleError(e, "cameraUnavailable"));
    }
  }

  async function toggleVoice() {
    setError(null);
    if (recording && recorder.current) {
      const note = await recorder.current.stop();
      recorder.current = null;
      setRecording(false);
      onChange({ ...value, voiceNote: note });
      return;
    }
    try {
      recorder.current = await startVoiceNote();
      setRecording(true);
    } catch (e) {
      setError(handleError(e, "micUnavailable"));
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-base text-ink-muted">{t("report.optional")}</p>
      {error && <ErrorMessage kind={error} />}
      <div className="flex flex-wrap gap-3">
        <input ref={fileRef} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => onPhoto(e.target.files?.[0])} />
        <Button variant="outline" onClick={() => fileRef.current?.click()}>
          <Camera aria-hidden className="size-5" />
          {t("report.addPhoto")}
        </Button>
        <Button variant={recording ? "default" : "outline"} onClick={toggleVoice} aria-pressed={recording}>
          {recording ? <Square aria-hidden className="size-5" /> : <Mic aria-hidden className="size-5" />}
          {recording ? t("report.stopRecording") : t("report.recordVoice")}
        </Button>
      </div>
      {value.photo && (
        <figure className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value.photo} alt={t("report.photoAlt")} className="size-24 rounded-2xl object-cover" />
          <figcaption className="text-base text-ink">{t("report.photoAdded")}</figcaption>
          <Button variant="ghost" size="icon" aria-label={t("common.remove")} onClick={() => onChange({ ...value, photo: undefined })}>
            <Trash2 aria-hidden className="size-5" />
          </Button>
        </figure>
      )}
      {value.voiceNote && (
        <div className="flex flex-wrap items-center gap-3">
          <audio controls src={value.voiceNote} className="max-w-full" aria-label={t("report.voiceAdded")} />
          <Button variant="ghost" size="icon" aria-label={t("common.remove")} onClick={() => onChange({ ...value, voiceNote: undefined })}>
            <Trash2 aria-hidden className="size-5" />
          </Button>
        </div>
      )}
      <label className="flex flex-col gap-2">
        <span className="text-base font-medium text-ink">{t("report.noteLabel")}</span>
        <Textarea value={value.note ?? ""} maxLength={500} onChange={(e) => onChange({ ...value, note: e.target.value })} className="rounded-2xl" />
      </label>
    </div>
  );
}
