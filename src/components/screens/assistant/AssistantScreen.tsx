"use client";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { WhenReady } from "@/components/common/ScreenSkeleton";
import { Button } from "@/components/ui/button";
import { BotMessage } from "./BotMessage";
import { Composer } from "./Composer";
import { useAssistantChat } from "./useAssistantChat";

const CHIPS = ["chipClinics", "chipRoad", "chipSchool"] as const;

export function AssistantScreen() {
  return (
    <WhenReady>
      <AssistantBody />
    </WhenReady>
  );
}

function AssistantBody() {
  const t = useTranslations("assistant");
  const { entries, ask, busy } = useAssistantChat();
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView?.({ block: "end", behavior: "smooth" });
  }, [entries]);

  return (
    <>
      <PageHeader title={t("title")} />
      {entries.length === 0 && (
        <section className="flex flex-col gap-4 card p-5">
          <p className="text-lg text-ink">{t("intro")}</p>
          <div className="flex flex-wrap gap-2">
            {CHIPS.map((chip) => (
              <Button key={chip} variant="outline" className="h-auto min-h-12 max-w-full py-2 whitespace-normal" onClick={() => ask(t(chip))}>
                {t(chip)}
              </Button>
            ))}
          </div>
        </section>
      )}
      <div role="log" aria-live="polite" aria-label={t("conversation")} className="flex flex-1 flex-col gap-3">
        {entries.map((e) =>
          e.from === "you" ? (
            <p key={e.id} className="max-w-[36rem] self-end rounded-3xl rounded-tr-md bg-brand px-4 py-3 text-base whitespace-pre-line text-white">
              <span className="sr-only">{t("you")}: </span>
              {e.text}
            </p>
          ) : (
            <BotMessage key={e.id} entry={e} />
          ),
        )}
        <div ref={end} />
      </div>
      <Composer onAsk={ask} busy={busy} />
    </>
  );
}
