import { useId } from "react";

/** SaarthiLink mark: a road on the Imperium pink-violet-periwinkle gradient. */
export function AppLogo({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 512 512" aria-hidden className={className}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--sl-pink)" />
          <stop offset="0.5" stopColor="var(--sl-violet)" />
          <stop offset="1" stopColor="var(--sl-periwinkle)" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="140" fill={`url(#${id})`} />
      <path d="M176 432 C 196 320 316 312 336 80" fill="none" stroke="var(--sl-background)" strokeWidth="48" strokeLinecap="round" />
    </svg>
  );
}

/** "Saarthi" in ink plus "Link" in brand purple, like the Imperium Networks wordmark. */
export function Wordmark({ name, className }: { name: string; className?: string }) {
  const split = name.match(/^(.*?)(Link)$/);
  return (
    <span className={`font-display font-bold tracking-tight text-ink ${className ?? ""}`}>
      {split ? (
        <>
          {split[1]}
          <span className="text-brand">{split[2]}</span>
        </>
      ) : (
        name
      )}
    </span>
  );
}
