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

## Phase 1: Design system and layout ✅

**Built**
- Responsive shell (`src/components/shell`): Gmail-style Material 3. Navigation drawer with a "Compose"-style Report button from 768px; M3 navigation bar with a centre FAB under 768px; More sheet for staff; pill top bar with village name, network status and profile avatar; skip link; 1200px max content width.
- Shared components (`src/components/common`): StatusPill, RoadCard (card and list-row variants), BottomSheet, EmptyState, ErrorMessage (takes a message kind, never an Error), NetworkBanner + NetworkPill, SyncBadge, ConfirmDialog, ShowMoreList (5 then "Show more"), PageHeader.
- Examples page at `/[locale]/examples/` showing every component in each state.

**Tested**
- Vitest: a test file for every shared component plus role-based navigation (52 tests in total, all passing).
- In the browser at 360, 390, 768 and 1440px: no horizontal scroll and no overflowing or cut-off navigation labels in en, hi, mr or kok at 360px.

**Left**
- The 1024px breakpoint is covered by the Playwright viewport matrix in Phase 2/7.

## Phase 2: Resident flows ✅

**Built**
- Home (village status, alternates button, 3 nearest problems as a Gmail-style list, Report), Map (Leaflet; blocked red, alternates blue, open green, unchecked amber dashed; tap a road for a details sheet), Report (3 steps: road by search or GPS → blocked/open → optional photo, voice note and note → send; success message from the spec with live sync status), Alternate roads (up to 3, distance, time, villages passed, safety badge, "Check this route"), Alerts (plain-language status changes), Profile (language, village, save village map for offline, sending status + "Send now", 108/112, account and sample-mode role picker).
- Every write goes through the outbox; each report shows saved / queued / synced / conflict.
- Offline map tiles: "Save village map" fills the same cache the service worker serves from.
- Skeleton loading on every screen; no spinners.
- UI restyled to Gmail (Material 3) at the user's request: Google Material Symbols, dark blue primary actions (DECISIONS #16–17).
- Postbuild step `scripts/flatten-rsc.mjs`: Next 16's static export writes prefetch payloads as nested folders but the client requests flat names; without it, plain static hosts return 404s.

**Tested**
- Vitest: 56 tests (adds tile math and route ranking).
- Playwright against the production build (`tests/e2e`):
  - `report-offline`: on a 390px phone, report while offline → "Saved on phone", reload offline still shows 1 waiting, back online → "All reports sent". Passes.
  - `layout`: every resident screen in en/hi/mr/kok at 360/390/768/1024/1440px has no horizontal scroll; bottom bar on phones, drawer from 768px. 25/25 pass.

**Left**
- Assistant screen is a stub until Phase 4. Courier export UI arrives in Phase 5. Risk badge arrives in Phase 6.

## Phase 3: Verification queue and admin panel ✅

**Built**
- **Sign-in** (`/signin`): volunteers sign in with phone number + SMS code; panchayat admins with email + password, then a code from an authenticator app (Firebase TOTP 2FA). Admin accounts without a second factor are refused. Residents never sign in. In sample mode the page points to the role picker instead. Staff can sign out from Profile.
- **Volunteer queue** (`/volunteer`): roads sorted by priority (services cut off, then time waiting). Each card has a map drawing of the road (works offline, no tiles), the latest photo, report notes, "Confirm open", "Still blocked", "Unable to check" and a note field. A check updates the road status at once.
- **Admin panel** (`/admin/...`), each screen limited to the roles allowed to use it:
  - Dashboard: village counts by status, active alerts, reports in 24 hours, volunteers online; map left and "needs attention" queue right from 1024px.
  - Live map: every road by status, filtered by village, service and time.
  - Reports: grouped by road with trust score and conflict flag; mark open, mark blocked, assign volunteer, merge duplicates, dismiss spam (with one confirmation).
  - Roads and services: edit names, SMS codes and endpoints, link services, and preview what a block would cut off.
  - Villages: add (super admin only) or edit villages, centre, boundary points and contact lists.
  - Facilities: approve or reject volunteers' suggestions.
  - Volunteers: invite by phone, assign villages, see checks and last activity, deactivate and reactivate.
  - Alert rules: plain-sentence rules with on/off, minutes, who to tell and escalation; notification log.
  - Analytics: average time to verify, reports resolved per village, most-blocked roads, CSV export (spreadsheet formulas neutralised).
  - Audit log: who, what and when for every change.
  - Roles: what each role can do, and who has which role (super admin only).
- **Server side:**
  - `firestore.rules` now match the app's data model: roads use `verifiedStatus`/`verifiedAt`/`verifiedBy`; volunteers may only record a check signed with their own id; only super admins change roles; a `routeChecks` rule was added.
  - Cloud Function `syncRoleClaims` mirrors the volunteers roster into Auth custom claims, which the rules read. `linkInvite` turns a phone invite into the volunteer's own record on first sign-in.
  - The Firestore uplink writes a volunteer's check and the road's new status in one transaction, and writes audit entries to `auditLog`.
- All new text is in en, hi, mr and kok.

**Tested**
- Vitest: 68 tests, all passing. New `src/lib/admin.test.ts` covers queue priority, duplicates, village scope, cut-off services, dashboard counts, time to verify, CSV quoting and formula safety, boundary parsing and phone numbers.
- Playwright against the production build: 59 passed, 16 skipped (phone-only tests on other sizes).
  - `staff-layout`: all 13 staff screens open for a super admin with no horizontal scroll, in en/hi/mr/kok at 360/390/768/1024/1440px. Residents and village admins get a sign-in prompt instead of screens they may not use.
  - `admin-flow` (390px phone): an admin reaches Reports through the More sheet, marks a blocked road open and sees it in the audit log; dismisses spam after one confirmation; a volunteer's check changes the road status residents see. Repeated 4 times with no failures.
- Firestore rules against the emulator (`npm run test:rules`, Java 25): 25 tests, 45 checks across residents, volunteers, village admins, super admins, viewers and profiles, all passing. As a check that the tests can fail, letting village admins change roles made the matching test fail.
- Fixed during testing:
  - Admin actions could be lost if the page reloaded within 150 ms, because the snapshot save was delayed. User actions now save immediately.
  - Long Konkani button labels overflowed 360px phones. Action buttons now wrap.
- The admin pages are left out of the offline precache, so residents do not download them. Precache is 6.6 MB, 275 files.

**Left**
- Cloud Functions (`functions/`) typecheck but have not been deployed or run in the emulator.
- Alert sending and escalation (FCM) are Phase 6; the rules screen only edits rules and shows the log.

## Phase 4: Assistant ✅

**Built**
- **Chat screen** (`/assistant`): suggested questions as one-tap chips ("Nearby clinics", "Another road to Shel", "Is school open?"), a question box with voice input (en-IN, hi-IN, mr-IN; Konkani uses the Marathi recogniser), and answers that each show when the information was last checked. The question box stays above the bottom bar on phones.
- **Safety:** questions that sound like emergencies show 108 and 112 first, in all four languages and with no signal. Medical questions get "I cannot give medical advice" and no advice.
- **No signal or server down:** a saved answer to the same question (with its original check time), or the 3 nearest saved places and whether the road to each is open.
- **Cloud Function `assistant`** (`functions/src/assistant/`): Gemini function calling with the 4 tools from the spec:
  - `get_road_status`: road status from Firestore, using the same status rules as the app.
  - `get_service_status`: whether each clinic, school, pharmacy or transport point can be reached.
  - `find_alternate_route`: up to 3 routes, safest first, with OSRM road distance and time.
  - `find_nearby_places`: OpenStreetMap places through Overpass, merged with the village's facilities.
- The Gemini key stays on the server. The phone sends only the question, its language, the village and the person's Firebase ID token. 30 questions per person per hour.
- Rules enforced in code: the model must use a tool; no tool data means a refusal; every answer carries the oldest check time behind it; errors never show details.

**Tested**
- Vitest: 102 tests, all passing. New ones:
  - Server (24): refuses when the tools return nothing, when the model answers without a tool, and when it never stops calling tools; picks the oldest check time; each tool's matching, fallback when OSRM or Overpass is down, and Overpass parsing.
  - Screen (10): chips ask in one tap; the answer shows "Information last checked 2 hours ago"; refusal text; 108/112 first for an emergency; saved answer and nearest places with no signal; emergency and medical detection in each language without false alarms on road questions.
- Playwright against the test build: 63 passed, 32 skipped (phone-only tests on other sizes). New `assistant` tests on a 390px phone: one-tap answer with the checked time and no key in the request; refusal on no data; a server error shows no error details; offline emergency shows 108 and 112 links and the nearest saved places.
- Checked by hand: Konkani at 360px has no sideways scroll and the chips wrap; desktop at 1440px.

**Left**
- The function is not deployed yet. To turn the assistant on:
  1. `firebase functions:secrets:set GEMINI_API_KEY`
  2. `firebase deploy --only functions`
  3. Put the function's URL in `.env.local` as `NEXT_PUBLIC_ASSISTANT_URL` and rebuild.
- Gemini model names change often: check `gemini-3.5-flash-lite` against the live models page before deploying, and set `GEMINI_MODEL` if needed.
- Until it is deployed, the app shows the offline fallback (saved answers and nearest saved places).

## Phase 5: Offline and backup layers ✅

**Built**
- **Offline queue** (layer 1): every write already had a client timestamp, device id and sync status (saved, queued, synced, conflict). New: **conflict records**. A volunteer check or status change that reaches the server after a newer check is kept in `conflicts`, never applied over the newer one. Profile tells the person their change is kept for review; admins see "Changes that arrived late" on the Reports screen. Works the same in sample mode.
- **Courier file** (layer 5), in Profile › Share without internet:
  - "Save N reports to file" writes waiting reports to a JSON file in the phone's Downloads. They stay waiting on that phone too.
  - "Open reports file" adds another phone's reports to this phone's queue, with their original time and device id, and sends them with the next sync. Opening the same file twice adds nothing. Reports are stored and forwarded: an imported report can be saved to a file again.
  - Files are checked strictly; carried reports count as unverified (DECISIONS #35–37).
- **SMS** (layer 4): `BLOCK <ROAD>` / `OPEN <ROAD>` parser (`src/lib/sms/parse.ts`) using the road SMS codes set in Roads and services, and a `smsWebhook` Cloud Function that saves the report and replies by SMS.
- **Phone-to-phone** (layer 2) and **village hub** (layer 3): interfaces with stubs and TODO notes in `src/lib/sync/layers.ts`.

**Tested**
- Vitest: 132 tests, all passing. New:
  - SMS: "BLOCK <ROAD>", "OPEN <ROAD>", case and spacing, missing road, other texts, road matching, webhook replies under 160 characters, volunteer trust, gateway field names.
  - Courier: file contents, strict import checks, trust downgrade, import once only, export keeps reports waiting.
  - Conflicts: what counts as late, the record kept, sample-mode uplink.
  - Layer stubs and the fallback uplink.
- Firestore rules against the emulator: 29 tests. New: conflict records can be created only in your own name and village, nobody can change or delete them, only staff read them; a report carried by file cannot be overwritten by a second copy.
- Playwright: 65 passed, 40 skipped (phone-only tests on other sizes). New `courier` test on a 390px phone: report offline → save to file → open on a second phone → added once → a bad file gets a plain message; admins see late changes. Phone tests repeated 3 times with no failures.

**Left**
- SMS needs a gateway account, DLT registration and `firebase functions:secrets:set SMS_WEBHOOK_SECRET` before it can be used.
- Phone-to-phone (Nearby Connections plugin) and the village hub are stubs.
- Conflict records can be read by admins but not yet marked "reviewed".

## Plan change: offline-only (in progress)

**Changed in the web app**
- Safety rules in the status code: residents never open a road; responder "Open" needs panchayat approval (also enforced by database rules); Open checks expire after 24 hours.
- Responders replace volunteers on every screen, in all four languages. Admin Reports screen has "Waiting for your approval".
- Network pill: Offline / Synced to village / Synced to hub, with "Online extra" as a separate chip.
- Report: safety line first, then five phrase buttons.
- Other roads: only fully checked routes are offered; otherwise "Stay where you are" with 108 and 112.
- Ask: fixed questions answered on the phone; typed AI questions only as an online extra.

**Tested**
- Vitest: 146 passing (new: safety rules, local answers, sync states, routes).
- Firestore rules: 31 passing (new: responders cannot open a road; can request it in their own name).
- Playwright: 64 passed, 36 skipped (size-specific). Updated: report, courier, admin approval flow, Ask.

**Left (needs native Android work or field data)**
- SQLite storage, Nearby Connections phone-to-phone sync, the village hub app and its local Wi-Fi sync, QR enrolment of responders, signed records.
- Offline vector map (PMTiles) and routing graph; the app still saves tiles from tile.openstreetmap.org, which the OSM tile policy does not allow for bulk download.
- Road-risk model with rainfall data date; needs (service requests); restoration of dependent services; IndicTrans2 pre-translation and Konkani review file.
- Cloud dependencies still in the core today: Firebase (stands in for the hub), Firebase phone sign-in for responders, tile.openstreetmap.org for map download.

## Simulation build

**Built:** SOS (3-second hold, GPS, packet under 200 bytes, channel fallback, saved-on-phone retry), safe places with offline routing over all of Goa and spoken guidance, danger zones with warnings, control room with priority queue and reply, hub server (`npm run hub`). See `docs/SIMULATION.md`.

**Tested:** 13 unit tests (packet, size limit, channel order, routes never cross a zone, also on the real Goa pack); 12 browser tests (hold needs 3 s, SOS → control room → reply, airplane mode after first visit, zone source/review shown, no technical text, fits 360 px and desktop). Full suites: 159 unit, 76 browser passing.

**Left:** real channels (need vendor, band, hardware), real danger-zone data with a reviewer, Capacitor Android build with native GPS, HTTPS for phones over the hub's Wi-Fi, review of the Hindi, Marathi and Konkani text.

## Simulation: roles, GPS village, SOS button (2026-12-11)
- Simulation mode is the default: any role is chosen in Profile, no sign-in (#59).
- All Goa villages load from the map pack; the phone's GPS picks the nearest one. No village picker, no "Add village" (#60).
- Red SOS button in the top bar on every resident screen, and an SOS card at the top of Home.
- Checks: tsc, eslint, vitest 159/159, Playwright 76 passed (54 skipped by screen size).

## Android app and modern look (2026-12-12)
- Debug APK built with Capacitor; white screen on launch fixed (page routing in `MainActivity`, no service worker in the app). `android/` now tracked.
- New look for the simulation shell, tab bars, cards and both maps (DECISIONS #64–65).
- Checks: tsc, eslint, vitest 159/159, `npm run build`, Gradle `assembleDebug`.
