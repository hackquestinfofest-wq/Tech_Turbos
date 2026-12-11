"use client";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { WhenReady } from "@/components/common/ScreenSkeleton";
import { Wifi } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { assistantUrl } from "@/lib/assistant/client";
import { LOCAL_QUESTIONS, type LocalQuestion } from "@/lib/assistant/local";
import { useNetworkState } from "@/lib/network";
import { BotMessage } from "./BotMessage";
import { Composer } from "./Composer";
import { LocalAnswer } from "./LocalAnswer";
import { useAssistantChat } from "./useAssistantChat";

export function AssistantScreen() {
  return (
    <WhenReady>
      <AssistantBody />
    </WhenReady>
  );
}

/**
 * Ask (SPEC.md › SCREENS (RESIDENT) 5): fixed questions answered from data on
 * the phone. Typed questions to the AI are an Online extra, shown only when a
 * connection exists; the screen is complete without them.
 */
function AssistantBody() {
  const t = useTranslations("ask");
  const [question, setQuestion] = useState<LocalQuestion | null>(null);
  const online = useNetworkState() === "online" && Boolean(assistantUrl());

  return (
    <>
      <PageHeader title={t("title")} />
      <section className="flex flex-col gap-4 card p-5">
        <p className="text-lg text-ink">{t("intro")}</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {LOCAL_QUESTIONS.map((q) => (
            <Button
              key={q}
              variant={question === q ? "default" : "outline"}
              aria-pressed={question === q}
              className="h-auto min-h-12 max-w-full justify-start py-2 text-left whitespace-normal"
              onClick={() => setQuestion(q)}
            >
              {t(`q.${q}`)}
            </Button>
          ))}
        </div>
      </section>
      {question && <LocalAnswer question={question} />}
      {online && <OnlineExtra />}
    </>
  );
}

function OnlineExtra() {
  const t = useTranslations("assistant");
  const ta = useTranslations("ask");
  const { entries, ask, busy } = useAssistantChat();
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView?.({ block: "end", behavior: "smooth" });
  }, [entries]);

  return (
    <section aria-labelledby="online-extra" data-testid="online-extra-ask" className="flex flex-col gap-3">
      <h2 id="online-extra" className="flex items-center gap-2 text-lg font-semibold text-ink">
        <Wifi aria-hidden className="size-5 text-ink-muted" />
        {ta("onlineTitle")}
      </h2>
      <p className="text-base text-ink-muted">{ta("onlineHint")}</p>
      <div role="log" aria-live="polite" aria-label={t("conversation")} className="flex flex-col gap-3">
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
    </section>
  );
}
