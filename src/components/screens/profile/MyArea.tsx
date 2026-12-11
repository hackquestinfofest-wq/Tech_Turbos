"use client";
import { useTranslations } from "next-intl";
import { LocateFixed } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useAppState } from "@/lib/data/store";
import { locate, useHere, useLocateState } from "@/lib/location";
import { useSession } from "@/lib/session";

/** "My village" comes from the device's GPS: the nearest village. No picker. */
export function MyArea() {
  const t = useTranslations("profile");
  const { villageId } = useSession();
  const village = useAppState((s) => s.snapshot.villages.find((v) => v.id === villageId));
  const here = useHere();
  const state = useLocateState();
  return (
    <div className="flex flex-col gap-2" data-testid="my-area">
      <span className="text-base font-medium text-ink">{t("village")}</span>
      <p className="text-lg font-semibold text-ink">{village?.name ?? "–"}</p>
      <p className="text-base text-ink-muted">
        {state === "finding" ? t("locating") : here ? t("fromGps", { m: Math.round(here.accuracyM) }) : t("noGpsVillage")}
      </p>
      <Button variant="outline" className="self-start" onClick={locate} disabled={state === "finding"}>
        <LocateFixed aria-hidden className="size-5" />
        {t("findMe")}
      </Button>
    </div>
  );
}
