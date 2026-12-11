"use client";
import { Info } from "@/components/icons";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { UserErrorKind } from "@/lib/errors";

/**
 * The only way to show a problem to users. It takes a message *kind*, never an
 * Error object, so stack traces, codes and raw messages cannot reach the UI.
 */
export function ErrorMessage({ kind, onRetry }: { kind: UserErrorKind; onRetry?: () => void }) {
  const t = useTranslations();
  return (
    <div role="alert" className="flex items-start gap-3 rounded-2xl bg-surface-container p-4">
      <Info aria-hidden className="mt-0.5 size-6 shrink-0 text-brand" />
      <div className="flex flex-1 flex-col gap-3">
        <p className="text-base text-ink">{t(`errors.${kind}`)}</p>
        {onRetry && (
          <Button variant="outline" onClick={onRetry} className="self-start">
            {t("common.tryAgain")}
          </Button>
        )}
      </div>
    </div>
  );
}
