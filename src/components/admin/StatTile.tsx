import type { LucideIcon } from "@/components/icons";
import { cn } from "@/lib/utils";

/** One number with a label, for the dashboard and analytics. */
export function StatTile({ label, value, icon: Icon, tone = "brand" }: { label: string; value: string | number; icon: LucideIcon; tone?: "brand" | "open" | "blocked" | "unverified" }) {
  const toneClass = {
    brand: "bg-active text-brand",
    open: "bg-status-open/10 text-status-open",
    blocked: "bg-status-blocked/10 text-status-blocked",
    unverified: "bg-status-unverified/15 text-ink",
  }[tone];
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-background p-4">
      <span aria-hidden className={cn("flex size-11 shrink-0 items-center justify-center rounded-full", toneClass)}>
        <Icon className="size-6" />
      </span>
      <div className="flex min-w-0 flex-col">
        <span className="font-display text-2xl leading-tight font-bold text-ink">{value}</span>
        <span className="text-base leading-snug text-ink-muted">{label}</span>
      </div>
    </div>
  );
}
