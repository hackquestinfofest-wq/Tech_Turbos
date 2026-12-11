"use client";
import { CircleCheck, CircleHelp, CircleX, TriangleAlert } from "@/components/icons";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { RoadStatus } from "@/lib/types";

const STYLE: Record<RoadStatus, { icon: typeof CircleCheck; colour: string }> = {
  open: { icon: CircleCheck, colour: "border-status-open" },
  blocked: { icon: CircleX, colour: "border-status-blocked" },
  unverified: { icon: CircleHelp, colour: "border-status-unverified" },
  conflicting: { icon: TriangleAlert, colour: "border-status-unverified" },
};

const ICON_COLOUR: Record<RoadStatus, string> = {
  open: "text-status-open",
  blocked: "text-status-blocked",
  unverified: "text-status-unverified",
  conflicting: "text-status-unverified",
};

/**
 * Road status as a Material 3 chip. Colour is never the only cue: each status has its
 * own icon and a text label. Amber is used for the border only, because amber
 * text on white does not meet contrast rules.
 */
export function StatusPill({ status, size = "md", className }: { status: RoadStatus; size?: "md" | "lg"; className?: string }) {
  const t = useTranslations("status");
  const { icon: Icon, colour } = STYLE[status];
  return (
    <span
      data-status={status}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border-[1.5px] bg-background font-semibold whitespace-nowrap text-ink",
        size === "lg" ? "h-10 px-4 text-lg" : "h-8 px-3 text-base",
        colour,
        className,
      )}
    >
      <Icon aria-hidden className={cn(size === "lg" ? "size-5" : "size-4", ICON_COLOUR[status])} />
      {t(status)}
    </span>
  );
}
