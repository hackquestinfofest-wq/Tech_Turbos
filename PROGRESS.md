# Progress

## Phase 0: Setup ✅

**Built**
- Next.js 16 App Router, TypeScript, Tailwind v4, shadcn/ui (button, input, textarea, dialog, sheet, tabs, badge, card, skeleton, switch, select; resized to 48px targets and 16px text).
- next-intl with en, hi, mr, kok (`messages/*.json`), static locale routes.
- Leaflet, react-leaflet, Turf (distance, length), Serwist (service worker in `src/sw/sw.ts`, built by `scripts/build-sw.mjs`), Capacitor config.
- Firebase: `firebase.json` (auth, firestore, functions, storage, hosting, UI emulators), `.firebaserc` (`demo-saarthilink`), `firestore.rules`, `storage.rules`, `firestore.indexes.json`.
- Theme: `src/theme/tokens.ts` with the exact spec colours, mirrored in `globals.css`. Restyled to Gmail-style Material 3 surfaces built from tints of those tokens (DECISIONS.md #6).
- Client data layer: IndexedDB snapshot + outbox, store, sync engine, Demo/Firestore uplinks, lazy Firebase SDK.
- `.env.example` with variable names only.

**Tested**
- `npm test`: theme tokens (no hex outside the token set), message parity across 4 languages (same keys, no empty strings, same placeholders), road-status derivation (10 cases).
- `npm run build` produces `out/` and a service worker precaching 91 files.

**Left**
- Firestore emulator needs Java 21+ (machine has 1.8).
