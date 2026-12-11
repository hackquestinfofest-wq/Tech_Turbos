/** SaarthiLink mark: a road on the brand blue. */
export function AppLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" aria-hidden className={className}>
      <rect width="512" height="512" rx="128" fill="var(--sl-primary-dark)" />
      <path d="M176 432 C 196 320 316 312 336 80" fill="none" stroke="var(--sl-background)" strokeWidth="48" strokeLinecap="round" />
    </svg>
  );
}
