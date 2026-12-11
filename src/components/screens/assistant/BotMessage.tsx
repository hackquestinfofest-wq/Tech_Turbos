"use client";
import { useTranslations } from "next-intl";
import { CloudOff, Clock } from "@/components/icons";
import { useRelativeTime } from "@/hooks/useRelativeTime";
import { EmergencyCard } from "./EmergencyCard";
import { SavedPlaces } from "./SavedPlaces";
import type { ChatEntry } from "./useAssistantChat";

type Bot = Extract<ChatEntry, { from: "bot" }>;

function CheckedLine({ at }: { at: number | null }) {
  const t = useTranslations();
  const ago = useRelativeTime();
  return (
    <p data-testid="last-checked" className="flex items-center gap-1.5 text-sm text-ink-muted">
      <Clock aria-hidden className="size-4" />
      {at ? t("assistant.lastChecked", { time: ago(at) }) : t("time.neverChecked")}
    </p>
  );
}

function Body({ entry }: { entry: Bot }) {
  const t = useTranslations("assistant");
  switch (entry.state) {
    case "pending":
      return (
        <div role="status" className="flex flex-col gap-2">
          <span className="sr-only">{t("thinking")}</span>
          <div aria-hidden className="h-4 w-48 max-w-full animate-pulse rounded-full bg-surface-container" />
          <div aria-hidden className="h-4 w-32 animate-pulse rounded-full bg-surface-container" />
        </div>
      );
    case "answer":
      return (
        <>
          <p className="text-base whitespace-pre-line text-ink">{entry.text}</p>
          <CheckedLine at={entry.checkedAt} />
        </>
      );
    case "noData":
      return <p className="text-base text-ink">{t("noData")}</p>;
    case "tooMany":
      return <p className="text-base text-ink">{t("tooMany")}</p>;
    case "offline":
      return (
        <>
          <p className="flex items-center gap-2 text-base text-ink">
            <CloudOff aria-hidden className="size-5 shrink-0 text-ink-muted" />
            {t("offlineIntro")}
          </p>
          {entry.saved ? (
            <div data-testid="saved-answer" className="flex flex-col gap-1 rounded-2xl bg-surface-container p-3">
              <p className="text-sm font-semibold text-ink">{t("offlineTitle")}</p>
              <p className="text-base whitespace-pre-line text-ink">{entry.saved.reply.text}</p>
              <CheckedLine at={entry.saved.reply.checkedAt} />
            </div>
          ) : (
            <SavedPlaces />
          )}
        </>
      );
  }
}

export function BotMessage({ entry }: { entry: Bot }) {
  const t = useTranslations("assistant");
  return (
    <div data-testid="bot-message" data-state={entry.state} className="flex max-w-[44rem] flex-col gap-3 self-start rounded-3xl rounded-tl-md border border-line bg-background p-4 shadow-card">
      <p className="sr-only">{t("bot")}</p>
      {entry.emergency && <EmergencyCard />}
      {entry.medical && !entry.emergency && <p className="text-base font-medium text-ink">{t("noMedical")}</p>}
      <Body entry={entry} />
    </div>
  );
}
