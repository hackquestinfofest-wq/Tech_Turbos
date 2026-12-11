# SaarthiLink — Product Specification

A mobile-first web app (installable and Capacitor-packaged for Android/iOS) that shows which roads and essential services are cut off in isolated villages, verifies road status, suggests safe alternate roads, and lets residents ask an AI assistant questions. Works offline first.

## THEME
- Primary blue #1565C0, dark blue #0D47A1, light blue #E3F2FD, background white #FFFFFF, text #1A1A1A, muted text #5F6368.
- Status colours are semantic only: green #2E7D32 = verified open, amber #F9A825 = unverified/conflicting, red #C62828 = blocked. Never use these for decoration.
- Typography: Roboto or Noto Sans (supports Devanagari and Konkani). Minimum body text 16px. Touch targets at least 48px.
- Style: Google Material 3 patterns. Rounded cards, generous spacing, no more than 3 colours per screen.

## USERS
1. Resident (no login, anonymous auth, can use offline).
2. Volunteer (phone OTP login, verifies roads on the ground).
3. Panchayat admin (email or phone login with 2FA, full dashboard).
4. Service provider (read-only view of cut-off services).

## LANGUAGES
English, Hindi, Marathi, Konkani. Use next-intl. Every string is translatable. Voice input and voice notes in all four.

## MOBILE NAVIGATION (under 768px)
- Bottom navigation bar, fixed, 4 items with icon and label: Home (map and status), Report (center, elevated blue FAB), Assistant (chat), Alerts (notifications).
- Admin and volunteer views use the same bottom bar on phones, with extra items under a "More" sheet.
- Top app bar shows the village name and the network status pill.
- Bottom sheets slide up for details. No hover-only interactions.

## DESKTOP/TABLET (768px and up)
- Left sidebar navigation replaces the bottom bar. Content uses a max width of 1200px.
- Admin dashboard uses a two-column layout: a map on the left, a queue on the right.
- All layouts use CSS grid and flex, never fixed pixel widths. Test at 360px, 390px, 768px, 1024px, and 1440px.

## SCREENS (RESIDENT)
1. Home: Village card with the current status (Open/Blocked/Unverified), "Show alternate roads" button, the 3 nearest issues, and the Report button. A banner shows the network state: Online, Offline (saved on phone), or SMS only.
2. Map: Leaflet with offline tiles for the village. Blocked roads in red, alternates in blue. Tap a road for details: status, last checked time, services affected.
3. Report: 3 steps. Step 1: pick the road (search or map pin, auto-detected from GPS when possible). Step 2: blocked or open. Step 3: optional photo or voice note, then submit. Success message: "Thank you. Your report is saved and will be shared when we connect."
4. Alternate roads: up to 3 routes, each with distance, time, villages passed, and a safety badge. "Check this route" sends a volunteer request.
5. Assistant: chat interface like ChatGPT. Suggested prompts shown as chips ("Nearby clinics", "Another road to Shel", "Is school open?"). Voice input button. Every answer shows the time of last check.
6. Alerts: a list of status changes for the user's village, in plain language.
7. Profile and settings: language, village, offline download, sync status, emergency numbers (108, 112).

## SCREENS (VOLUNTEER)
- Verification queue sorted by priority (services affected, time since report). Each card has: map snippet, photo, "Confirm open", "Still blocked", "Unable to check", and a note field.
- Completed checks update the road status immediately.

## ADMIN PANEL (desktop-first, works on phones)
- Dashboard: villages by status (count cards), active alerts, reports in the last 24 hours, and volunteers online.
- Live map with all roads coloured by status. Filter by village, service, or time.
- Reports queue: all incoming reports, grouped by road, with trust score and conflict flags. Actions: assign volunteer, mark verified, mark blocked, merge duplicates, dismiss spam.
- Roads and dependencies: edit road details and link each road to services (school, clinic, transport). Preview what a status change affects.
- Villages: add or edit villages and boundaries. Manage contact lists.
- Facilities: approve or reject clinics, schools, and pharmacies added by volunteers.
- Volunteers: invite by phone, assign villages, see activity, deactivate.
- Alerts: rules (e.g., notify admin when a road is blocked for more than 30 minutes), notification log, escalation chain.
- Analytics: time to verified status, reports resolved per village, most-blocked roads. Export CSV.
- Audit log: every status change with who, when, and what.
- Roles: Super admin, Village admin, Volunteer, Viewer. Enforced in Firestore security rules, not just the UI.

## OFFLINE AND SYNC (layers, in order of fallback)
1. Phone-first: Firestore offline persistence and a local queue. Service worker (Serwist) caches the app shell. Capacitor bundles the app for native installs.
2. Phone-to-phone sharing: Android Nearby Connections API. Reports hop between phones (store and forward) until one reaches the internet.
3. Village hub: optional local server (Raspberry Pi or laptop) on a local Wi-Fi network. Syncs when the uplink returns. Runs on solar power with a battery.
4. SMS/USSD: residents on basic phones send "BLOCK <ROAD>" or "OPEN <ROAD>". The server parses and saves the report. Requires DLT registration in India.
5. Courier export: a volunteer exports a sync bundle (QR or file) and imports it at the next connection point.
- Every record has a client timestamp, a sync status (saved, queued, synced, conflict), and a device ID.
- Late reports are shown as "reported X hours ago, unconfirmed". They never overwrite a newer verified status.
- Conflicts are kept, not discarded. The road shows Conflicting until a volunteer resolves it.

## ERROR AND UX RULES
- No stack traces, error codes, or technical terms in the UI. Show plain language and one next step: "Could not send. Saved on your phone. We will send it when signal returns."
- Log all errors to an error monitor (e.g., Sentry) with user-safe messages.
- Empty states explain what to do next. Loading states use skeletons, not spinners.
- Confirm destructive actions with a single sentence and two buttons.
- Keep the UI uncluttered: max 3 cards per screen, no more than 5 visible items in a list before "Show more".

## AI ASSISTANT (Gemini)
- Gemini function calling with 4 tools: find_nearby_places (OpenStreetMap via Overpass), get_road_status (Firestore), find_alternate_route (OpenRouteService or OSRM), get_service_status.
- Answers come only from tool data. Each answer includes the last-checked time.
- Gemini API key stays on the server (Cloud Functions or Cloud Run). Never in the client.
- For emergencies, show 108 and 112 first. No medical advice.
- If Gemini is unavailable offline, show cached answers and the nearest saved facilities.

## ML
- Road-risk model: gradient boosting (XGBoost or scikit-learn) on rainfall (IMD), elevation, past reports, and season. Trained on simulated data first, retrained on verified outcomes. Output shown as a risk badge, never as a route decision.
- Report-trust classifier: flags duplicates and likely spam. Feeds the trust weights (volunteer 3, GPS resident 2, unverified 1, half-life 3 hours).

## TECH STACK
- Frontend: Next.js (App Router), TypeScript, Tailwind, shadcn/ui, next-intl, Leaflet and Turf.js.
- Backend: Firebase Auth, Firestore, Cloud Functions, Cloud Messaging, Storage.
- Offline: Serwist, Capacitor (Android and iOS).
- AI: Gemini API. ML: Python with scikit-learn or XGBoost in a notebook and an inference endpoint.
- Testing: Vitest, Playwright (mobile and desktop viewports), Firebase emulator for rules.

## ACCEPTANCE CRITERIA
- Works on a 360px-wide Android phone and a 1440px laptop with no horizontal scroll.
- Key tasks take no more than 3 taps: report a road, check a route, ask a question.
- Initial load under 3 seconds on a 3G connection. Offline start works after first visit.
- No developer error text is visible to users in any state.
- Admin can resolve a report in under 2 minutes.
- Every screen works in all four languages with no overflow.
- Accessibility: WCAG 2.1 AA contrast, screen reader labels, focus states.
