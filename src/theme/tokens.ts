/**
 * SaarthiLink colours: the Imperium Networks theme (imperiumnetworks.in),
 * chosen by the product owner to replace the original SPEC.md blues.
 * Road status colours stay as SPEC.md defines them: semantic only, never decoration.
 * globals.css mirrors these values; tokens.test.ts keeps them in sync.
 */
export const brand = {
  primary: "#7445D1", // Imperium purple: primary actions
  violet: "#8B2CF5",
  pink: "#FF4FD8",
  periwinkle: "#7F8CF8", // alternate roads on the map ("blue")
  lavender: "#E9D5FF",
  surfaceAlt: "#F8F5FF", // app background
  border: "#ECE6F7",
  background: "#FFFFFF",
  ink: "#0B0B12", // headings
  text: "#4A4A5A", // body text
  textMuted: "#6B6B7B",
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
