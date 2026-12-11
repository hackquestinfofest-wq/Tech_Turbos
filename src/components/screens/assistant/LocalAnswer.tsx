"use client";
import { useTranslations } from "next-intl";
import { useRelativeTime } from "@/hooks/useRelativeTime";
import { useRoadStatuses } from "@/hooks/useRoadStatuses";
import { placeAnswers, roadsAnswer, type LocalQuestion } from "@/lib/assistant/local";
import { useAppState } from "@/lib/data/store";
import { useSession } from "@/lib/session";
import { EmergencyCard } from "./EmergencyCard";

/** The answer to one fixed question, worked out on this phone with no connection. */
export function LocalAnswer({ question }: { question: LocalQuestion }) {
  const t = useTranslations("ask");
  const ago = useRelativeTime();
  const { villages, facilities, roads } = useAppState((s) => s.snapshot);
  const { villageId } = useSession();
  const statuses = useRoadStatuses();
  const village = villages.find((v) => v.id === villageId);

  if (question === "emergency") return <EmergencyCard />;

  if (question === "roads") {
    const { open, others } = roadsAnswer(villageId, roads, statuses);
    return (
      <div data-testid="local-answer" className="flex flex-col gap-2 card p-5 text-base text-ink">
        {open.length === 0 && <p>{t("roadsNone")}</p>}
        <ul className="flex flex-col gap-1">
          {open.map(({ road, checkedAt }) => (
            <li key={road.id}>{t("roadOpen", { road: road.name, time: checkedAt ? ago(checkedAt) : "" })}</li>
          ))}
        </ul>
        {others > 0 && <p className="text-ink-muted">{t("roadsOthers", { count: others })}</p>}
        <p className="text-ink-muted">{t("noSafeClaim")}</p>
      </div>
    );
  }

  const places = placeAnswers(question, village, facilities, roads, statuses);
  return (
    <div data-testid="local-answer" className="flex flex-col gap-3 card p-5 text-base text-ink">
      {places.length === 0 && <p>{t("noPlaces")}</p>}
      <ul className="flex flex-col gap-3">
        {places.map((p) => (
          <li key={p.facility.id} data-access={p.access}>
            <span className="font-medium">{t("place", { name: p.facility.name, km: p.km })}</span>{" "}
            {p.access === "reachable" && t("reachable", { road: p.road!.name, time: p.checkedAt ? ago(p.checkedAt) : "" })}
            {p.access === "cutOff" && t("cutOff", { road: p.road!.name })}
            {p.access === "notChecked" && t("notChecked")}
          </li>
        ))}
      </ul>
      <p className="text-ink-muted">{t("noSafeClaim")}</p>
    </div>
  );
}
