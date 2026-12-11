"use client";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { ErrorMessage } from "@/components/common/ErrorMessage";
import { Download, Upload } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useAppState } from "@/lib/data/store";
import { handleError, type UserErrorKind } from "@/lib/errors";
import { carriedCount, exportBundle, importBundle } from "@/lib/sync/courier";

/** Saves the file to the phone's Downloads, from where it can be sent by Bluetooth or carried. */
function deliver(fileName: string, json: string) {
  const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: fileName });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Courier layer: carry reports in a file to a place with signal (SPEC.md › OFFLINE AND SYNC, layer 5). */
export function CourierSection() {
  const t = useTranslations("profile");
  const waiting = carriedCount(useAppState((s) => s.outbox));
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<UserErrorKind | null>(null);

  async function onExport() {
    setError(null);
    try {
      const result = await exportBundle();
      if (!result) return setMessage(t("courierNothing"));
      deliver(result.fileName, result.json);
      setMessage(t("exported", { count: result.count }));
    } catch (e) {
      setError(handleError(e, "generic", { where: "courier.export" }));
    }
  }

  async function onImport(file: File | undefined) {
    if (!file) return;
    setError(null);
    setMessage("");
    try {
      const result = await importBundle(await file.text());
      if (!result) return setError("importFailed");
      setMessage([t("imported", { count: result.added }), result.skipped ? t("importSkipped", { count: result.skipped }) : ""].join(" ").trim());
    } catch (e) {
      setError(handleError(e, "importFailed", { where: "courier.import" }));
    } finally {
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div data-testid="courier" className="flex flex-col gap-3 border-t border-outline-variant pt-4">
      <div>
        <h3 className="text-base font-medium text-ink">{t("courier")}</h3>
        <p className="text-base text-ink-muted">{t("courierHint")}</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" onClick={onExport} disabled={waiting === 0} className="h-auto min-h-12 max-w-full py-2 whitespace-normal">
          <Download aria-hidden className="size-5 shrink-0" />
          {waiting > 0 ? t("exportCount", { count: waiting }) : t("exportBundle")}
        </Button>
        <Button variant="outline" onClick={() => input.current?.click()} className="h-auto min-h-12 max-w-full py-2 whitespace-normal">
          <Upload aria-hidden className="size-5 shrink-0" />
          {t("importBundle")}
        </Button>
        <input
          ref={input}
          type="file"
          accept="application/json,.json"
          aria-label={t("importBundle")}
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => void onImport(e.target.files?.[0])}
        />
      </div>
      {waiting === 0 && !message && <p className="text-sm text-ink-muted">{t("courierNothing")}</p>}
      <p role="status" aria-live="polite" className={message ? "text-base text-ink" : "sr-only"}>
        {message}
      </p>
      {error && <ErrorMessage kind={error} />}
    </div>
  );
}
