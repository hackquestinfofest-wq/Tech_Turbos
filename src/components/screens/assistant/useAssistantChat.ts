"use client";
import { useLocale } from "next-intl";
import { useCallback, useRef, useState } from "react";
import { askAssistant } from "@/lib/assistant/client";
import { classifyQuestion } from "@/lib/assistant/classify";
import { findSavedAnswer, saveAnswer, type SavedAnswer } from "@/lib/assistant/saved";
import { ASSISTANT_LOCALES, MAX_QUESTION_LENGTH, type AssistantLocale } from "@/lib/assistant/types";
import { useSession } from "@/lib/session";

export type BotState =
  | { state: "pending" }
  | { state: "answer"; text: string; checkedAt: number | null }
  | { state: "noData" }
  | { state: "tooMany" }
  /** No signal or server down: a saved answer if there is one, else the nearest saved places */
  | { state: "offline"; saved?: SavedAnswer };

export type ChatEntry =
  | { id: number; from: "you"; text: string }
  | ({ id: number; from: "bot"; emergency: boolean; medical: boolean } & BotState);

/** The conversation on this screen. Kept in memory; answers are saved on the phone for offline use. */
export function useAssistantChat() {
  const locale = useLocale();
  const { villageId } = useSession();
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const nextId = useRef(1);

  const ask = useCallback(
    async (raw: string) => {
      const question = raw.trim().slice(0, MAX_QUESTION_LENGTH);
      if (!question || busy) return;
      const flags = classifyQuestion(question);
      const botId = nextId.current + 1;
      nextId.current += 2;
      setEntries((e) => [
        ...e,
        { id: botId - 1, from: "you", text: question },
        { id: botId, from: "bot", ...flags, state: "pending" },
      ]);
      setBusy(true);

      const appLocale: AssistantLocale = ASSISTANT_LOCALES.find((l) => l === locale) ?? "en";
      const result = await askAssistant({ question, locale: appLocale, villageId });
      let next: BotState;
      if (result.ok && result.reply.kind === "answer") {
        next = { state: "answer", text: result.reply.text, checkedAt: result.reply.checkedAt };
        await saveAnswer(villageId, question, result.reply).catch(() => undefined);
      } else if (result.ok) {
        next = { state: "noData" };
      } else if (result.reason === "tooMany") {
        next = { state: "tooMany" };
      } else {
        next = { state: "offline", saved: await findSavedAnswer(villageId, question).catch(() => undefined) };
      }
      setEntries((e) => e.map((m) => (m.id === botId && m.from === "bot" ? { ...m, ...next } as ChatEntry : m)));
      setBusy(false);
    },
    [busy, locale, villageId],
  );

  return { entries, ask, busy };
}
