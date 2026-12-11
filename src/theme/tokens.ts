/**
 * The only colours SaarthiLink may use (SPEC.md › THEME).
 * Status colours are semantic: never use them for decoration.
 * globals.css mirrors these values; tokens.test.ts keeps them in sync.
 */
export const brand = {
  primary: "#1565C0",
  primaryDark: "#0D47A1",
  primaryLight: "#E3F2FD",
  background: "#FFFFFF",
  text: "#1A1A1A",
  textMuted: "#5F6368",
} as const;

export const status = {
  open: "#2E7D32",
  unverified: "#F9A825",
  blocked: "#C62828",
} as const;

export const tokens = { ...brand, ...status } as const;

export type RoadStatusColour = keyof typeof status;

/** Minimum sizes from SPEC.md: 16px body text, 48px touch targets. */
export const sizes = { minBodyTextPx: 16, minTouchTargetPx: 48 } as const;
