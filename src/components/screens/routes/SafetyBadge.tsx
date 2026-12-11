"use client";
import { CircleCheck, CircleX, TriangleAlert } from "@/components/icons";
import { useTranslations } from "next-intl";
import type { Safety } from "@/lib/routes";

const STYLE = {
  checked: { icon: CircleCheck, border: "border-status-open", fg: "text-status-open" },
  notChecked: { icon: TriangleAlert, border: "border-status-unverified", fg: "text-status-unverified" },
  blocked: { icon: CircleX, border: "border-status-blocked", fg: "text-status-blocked" },
};

export function SafetyBadge({ safety }: { safety: Safety }) {
  const t = useTranslations("routes");
  const { icon: Icon, border, fg } = STYLE[safety];
  return (
    <span data-safety={safety} className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border bg-background px-2.5 text-base font-medium text-ink ${border}`}>
      <Icon aria-hidden className={`size-4 shrink-0 ${fg}`} />
      {t(safety)}
    </span>
  );
}
