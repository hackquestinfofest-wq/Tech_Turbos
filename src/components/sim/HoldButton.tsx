"use client";
import { useEffect, useRef, useState } from "react";

export const HOLD_MS = 3000;

/**
 * Press and hold for 3 seconds to fire. Letting go early cancels.
 * Works with touch, mouse, and keyboard (hold Space or Enter).
 */
export function HoldButton({ onFire, label, holdingLabel, disabled }: { onFire: () => void; label: string; holdingLabel: (s: number) => string; disabled?: boolean }) {
  const [progress, setProgress] = useState(0);
  const start = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  const stop = () => {
    clearInterval(timer.current);
    start.current = null;
    setProgress(0);
  };

  const begin = () => {
    if (disabled || start.current !== null) return;
    start.current = performance.now();
    setProgress(0.001);
    timer.current = setInterval(() => {
      if (start.current === null) return;
      const p = Math.min(1, (performance.now() - start.current) / HOLD_MS);
      setProgress(Math.max(p, 0.001));
      if (p >= 1) {
        stop();
        onFire();
      }
    }, 50);
  };

  useEffect(() => () => clearInterval(timer.current), []);

  const holding = progress > 0;
  const seconds = Math.ceil((HOLD_MS * (1 - progress)) / 1000);
  const deg = Math.round(progress * 360);

  return (
    <button
      type="button"
      data-testid="sos-hold"
      disabled={disabled}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        begin();
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          begin();
        }
      }}
      onKeyUp={stop}
      onBlur={stop}
      className="relative mx-auto flex size-60 touch-none select-none items-center justify-center rounded-full p-3 disabled:opacity-60"
      style={{ background: `conic-gradient(#0D47A1 ${deg}deg, #FFCDD2 ${deg}deg)` }}
    >
      <span className="flex size-full flex-col items-center justify-center rounded-full bg-status-blocked text-background shadow-lg">
        <span className="font-display text-6xl font-bold">SOS</span>
        <span aria-live="assertive" className="mt-1 px-4 text-center text-lg font-semibold">
          {holding ? holdingLabel(seconds) : label}
        </span>
      </span>
    </button>
  );
}
