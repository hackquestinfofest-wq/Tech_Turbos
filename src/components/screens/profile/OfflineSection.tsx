"use client";
import { Check, Download, RefreshCw } from "@/components/icons";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ErrorMessage } from "@/components/common/ErrorMessage";
import { Button } from "@/components/ui/button";
import { useAppState } from "@/lib/data/store";
import { handleError, type UserErrorKind } from "@/lib/errors";
import { useSession } from "@/lib/session";
import { flush } from "@/lib/sync/engine";
import { bboxOf, isMapSaved, saveVillageTiles, tileUrls } from "@/lib/tiles";
import { CourierSection } from "./CourierSection";

/** Offline download, sending status and the courier bundle. */
export function OfflineSection() {
  const t = useTranslations();
  const { villages, roads } = useAppState((s) => s.snapshot);
  const outbox = useAppState((s) => s.outbox);
  const { villageId } = useSession();
  const village = villages.find((v) => v.id === villageId);
  const [progress, setProgress] = useState<number | null>(null);
  const [saved, setSaved] = useState(() => typeof window !== "undefined" && isMapSaved(villageId));
  const [error, setError] = useState<UserErrorKind | null>(null);
  const pending = outbox.filter((e) => e.syncStatus === "saved" || e.syncStatus === "queued").length;
  const late = outbox.filter((e) => e.syncStatus === "conflict").length;

  async function download() {
    if (!village) return;
    setError(null);
    setProgress(0);
    try {
      const points = [village.center, ...village.boundary, ...roads.filter((r) => r.villageId === village.id).flatMap((r) => r.geometry)];
      await saveVillageTiles(village.id, tileUrls(bboxOf(points)), setProgress);
      setSaved(true);
    } catch (e) {
      setError(handleError(e, "loadFailed", { where: "tiles" }));
    } finally {
      setProgress(null);
    }
  }

  return (
    <section aria-labelledby="offline" className="flex flex-col gap-4 card p-5">
      <h2 id="offline" className="text-xl font-semibold">{t("profile.offline")}</h2>
      {saved && progress === null ? (
        <p className="flex items-center gap-2 text-base text-ink">
          <Check aria-hidden className="size-5 text-status-open" /> {t("profile.downloaded")}
        </p>
      ) : (
        <Button variant="secondary" onClick={download} disabled={progress !== null} className="self-start">
          <Download aria-hidden className="size-5" />
          {progress === null ? t("profile.downloadMap") : t("profile.downloading", { percent: progress })}
        </Button>
      )}
      {error && <ErrorMessage kind={error} />}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant pt-4">
        <div>
          <h3 className="text-base font-medium text-ink">{t("profile.syncStatus")}</h3>
          <p className="text-base text-ink-muted" data-testid="pending-count">
            {pending > 0 ? t("profile.pending", { count: pending }) : t("profile.allSent")}
          </p>
          {late > 0 && (
            <p className="text-base text-ink-muted" data-testid="late-count">
              {t("profile.conflicts", { count: late })}
            </p>
          )}
        </div>
        {pending > 0 && (
          <Button variant="outline" onClick={() => void flush()}>
            <RefreshCw aria-hidden className="size-5" /> {t("profile.sendNow")}
          </Button>
        )}
      </div>
      <CourierSection />
    </section>
  );
}
