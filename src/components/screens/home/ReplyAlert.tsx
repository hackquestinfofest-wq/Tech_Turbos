"use client";
import { useTranslations } from "next-intl";
import { ChevronRight, MessageSquareText } from "@/components/icons";
import { Link } from "@/i18n/navigation";
import { useControlReply } from "@/lib/sim/use-reply";

/** Shown on Home once the control room has answered this phone's SOS with roads. */
export function ReplyAlert() {
  const t = useTranslations("sim");
  const { reply } = useControlReply();
  if (!reply) return null;
  return (
    <Link href="/sos" role="alert" data-testid="reply-alert" className="flex min-h-16 items-center gap-4 rounded-3xl border-2 border-brand bg-active p-4 text-deep shadow-card">
      <MessageSquareText aria-hidden className="size-7 shrink-0" />
      <span className="flex flex-col">
        <span className="font-display text-xl font-bold">{t("replyTitle")}</span>
        <span className="text-base text-ink">{t("replyOpen")}</span>
      </span>
      <ChevronRight aria-hidden className="ml-auto size-6" />
    </Link>
  );
}
