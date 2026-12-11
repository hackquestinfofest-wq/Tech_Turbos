import type { LucideIcon } from "@/components/icons";
import { Inbox } from "@/components/icons";

/** Explains what is (not) here and what to do next. */
export function EmptyState({ message, icon: Icon = Inbox, action }: { message: string; icon?: LucideIcon; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl bg-background px-6 py-12 text-center">
      <Icon aria-hidden className="size-10 text-brand" />
      <p className="max-w-sm text-base text-ink-muted">{message}</p>
      {action}
    </div>
  );
}
