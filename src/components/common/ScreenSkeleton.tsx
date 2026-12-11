"use client";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppState } from "@/lib/data/store";

/** Skeleton shown until data has loaded from the phone. Never a spinner. */
export function ScreenSkeleton({ cards = 2 }: { cards?: number }) {
  return (
    <div className="flex flex-col gap-5" aria-busy="true">
      <Skeleton className="h-9 w-1/2 rounded-full bg-surface-container" />
      {Array.from({ length: cards }, (_, i) => (
        <Skeleton key={i} className="h-48 rounded-3xl bg-background" />
      ))}
    </div>
  );
}

/** Renders children once the local data is ready, a skeleton before. */
export function WhenReady({ children, cards }: { children: React.ReactNode; cards?: number }) {
  const ready = useAppState((s) => s.ready);
  return ready ? <>{children}</> : <ScreenSkeleton cards={cards} />;
}
