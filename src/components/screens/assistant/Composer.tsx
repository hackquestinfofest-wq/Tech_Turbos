"use client";
import { useTranslations } from "next-intl";
import { useCallback, useState } from "react";
import { Mic, MicOff, Send } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { MAX_QUESTION_LENGTH } from "@/lib/assistant/types";
import { useSpeechInput } from "./useSpeechInput";

/** Question box with voice input. Sticks above the bottom bar on phones. */
export function Composer({ onAsk, busy }: { onAsk: (q: string) => void; busy: boolean }) {
  const t = useTranslations("assistant");
  const [text, setText] = useState("");
  const onVoice = useCallback((spoken: string) => setText((v) => (v ? `${v} ${spoken}` : spoken)), []);
  const voice = useSpeechInput(onVoice);

  const submit = () => {
    if (!text.trim() || busy) return;
    onAsk(text);
    setText("");
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 flex items-end gap-2 rounded-[1.75rem] border border-line bg-background/95 p-2 shadow-card backdrop-blur-xl md:bottom-4"
    >
      <label htmlFor="assistant-question" className="sr-only">
        {t("inputLabel")}
      </label>
      <textarea
        id="assistant-question"
        value={text}
        maxLength={MAX_QUESTION_LENGTH}
        rows={1}
        placeholder={voice.listening ? t("listening") : t("placeholder")}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            submit();
          }
        }}
        className="field-sizing-content max-h-40 min-h-12 min-w-0 flex-1 resize-none bg-transparent px-3 py-3 text-base text-ink outline-none placeholder:text-ink-muted"
      />
      {voice.supported && (
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={voice.toggle}
          aria-pressed={voice.listening}
          aria-label={voice.listening ? t("stopListening") : t("voice")}
          className="size-12 shrink-0"
        >
          {voice.listening ? <MicOff aria-hidden className="size-6" /> : <Mic aria-hidden className="size-6" />}
        </Button>
      )}
      <Button type="submit" size="icon" disabled={busy || !text.trim()} aria-label={t("send")} className="size-12 shrink-0">
        <Send aria-hidden className="size-6" />
      </Button>
    </form>
  );
}
