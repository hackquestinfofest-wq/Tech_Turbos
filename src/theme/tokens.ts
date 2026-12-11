/**
 * SaarthiLink colours: the Imperium Networks theme (imperiumnetworks.in) with
 * blue actions taken from the SaarthiLink logo's water, chosen by the product owner.
 * Road status colours stay as SPEC.md defines them: semantic only, never decoration.
 * globals.css mirrors these values; tokens.test.ts keeps them in sync.
 */
export const brand = {
  primary: "#0A5BC4", // logo blue: primary actions
  sky: "#0098D8", // light end of the logo's water
  deep: "#003E9C", // dark end of the logo's water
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

/** Simulation screens (SOS, safe places, danger zones, control room): the brief's blue and white. */
export const sim = {
  simPrimary: "#1565C0",
  simSky: "#1E88E5",
  simDeep: "#0D47A1",
  simLight: "#E3F2FD",
  simLine: "#D6E4F5",
} as const;

export const tokens = { ...brand, ...status, ...sim } as const;

export type RoadStatusColour = keyof typeof status;

/** Minimum sizes from SPEC.md: 16px body text, 48px touch targets. */
export const sizes = { minBodyTextPx: 16, minTouchTargetPx: 48 } as const;
