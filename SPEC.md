# SaarthiLink — Product Specification (offline-only)

SaarthiLink helps panchayats, trained responders and service providers know which roads, settlements and services are cut off during monsoon floods, reconcile conflicting reports, coordinate needs and confirm restoration. Example: the Guleli–Murmune road in Sattari, Goa. **Every core feature works with no internet and no mobile signal.** Anything that needs a connection is an optional "Online extra", and the app never shows a broken or empty screen without it.

Anything marked **to validate** is a design choice or estimate that has not been tested in the field.

## THEME
- Primary blue #1565C0, dark blue #0D47A1, light blue #E3F2FD, background white #FFFFFF, text #1A1A1A, muted text #5F6368.
- Status colours are semantic only: green #2E7D32 = open (responder-checked), amber #F9A825 = reported / conflicting / not checked, red #C62828 = blocked. Never decorative.
- Noto Sans (Devanagari and Latin). Body text at least 16px. Touch targets at least 48px. Large icons on every action.
- Material 3 patterns. Rounded cards, generous spacing, no more than 3 colours per screen.

## SAFETY RULES (apply to every screen and message)
1. Residents report only what they can see from a safe distance. The report screen says so before the first step.
2. The app never tells anyone a road is "safe". It says who checked it and when: "Open — checked by PWD engineer, 14:20".
3. Residents are never given a route that uses a road that is blocked, reported blocked, conflicting, not checked, or whose last responder check has expired. If no such route exists, the app says "No checked road. Stay where you are and call 108 / 112" and shows the nearest help that can be reached.
4. Only trained responders verify a road in person. Nobody else is asked to go and check.
5. When reports disagree, the more cautious status wins until a responder resolves it.

## USERS AND ROLES
| Role | Who | Can do | How they are enrolled (offline) |
|---|---|---|---|
| Resident | Anyone in the village | See status, report what they see, ask fixed questions | Nothing to enrol. Anonymous device ID. |
| Trained responder | Fire and rescue, NDRF/SDRF teams, police, PWD engineers, panchayat staff, ASHA health workers, village emergency committee | Verify roads in person: mark Blocked, Open, or Unable to check | Admin enrols the phone at the hub by scanning a QR code. The phone gets a signing key tied to the person's name and role. |
| Panchayat admin | Panchayat secretary or sarpanch's delegate | Assign responders, approve status changes, manage roads, services and needs, see the full picture | Local account on the hub (password plus a second factor stored at the hub: to validate). |
| Service provider | School, clinic, bus depot, ration shop | Read-only view of which of their services are cut off; record a need | Enrolled at the hub like a responder, read-only. |

Status-change rule: a responder's **Blocked** applies at once (caution first). A responder's **Open** is shown to residents only after an admin approves it at the hub. An Open check expires after 24 hours (default, to validate with the panchayat; a shorter limit during heavy rain once rainfall data is loaded) and the road goes back to "Not checked".

## LANGUAGES
- Konkani, Marathi, Hindi, English. Every string is in message files and nothing is translated on the fly.
- Translations are made before the monsoon with IndicTrans2 (open source, MIT licence) on the hub laptop, then reviewed. Every emergency string in Konkani is reviewed by a native Konkani speaker. The reviewer's name and the review date are recorded per string in `messages/kok-review.json`.
- Voice input: an offline Konkani speech model is not confirmed (to validate). Until one is tested, input is large icons and fixed phrase buttons: "Road blocked", "Bridge washed away", "Water over road", "Landslide", "Medical help needed", "Need food or water", "Need transport". Voice input is a future option.

## NETWORK STATE (shown on every screen that shows or sends data)
| Pill | Meaning |
|---|---|
| Offline | Saved on this phone only |
| Synced to village | Passed to at least one other phone, which carries it on |
| Synced to hub | The hub has it; status comes from the hub's master copy |
| Online extra | A connection exists and an optional online extra is available |

Each screen also shows "Status as of <time of last hub sync>".

## SCREENS (RESIDENT)
1. Home: village card with status (Open / Blocked / Reported / Conflicting / Not checked), the 3 nearest problems, services cut off, the Report button, the network pill and "Status as of".
2. Map: offline district map. Roads coloured by status. Tap a road: status, who checked it and when, services affected.
3. Report: safety line first ("Report only what you can see from a safe place"). Step 1: pick the road (list, map, or GPS, which works with no signal). Step 2: a phrase button (blocked, bridge washed away, water over road, landslide, open). Step 3: optional photo, then save. Message: "Saved on your phone. It will reach the panchayat when phones meet or reach the hub."
4. Reachable help: nearest clinic, school, shelter or ration shop that can be reached by checked-open roads only, with distance and who checked each road. If none: rule 3 above.
5. Ask: fixed question buttons answered from data on the phone ("Is the clinic reachable?", "Is the school open?", "Which roads are open?"). Each answer shows its data time.
6. Alerts: status changes for the user's village, received from the hub or other phones.
7. Share: pair with a nearby phone or the hub to exchange reports (see sync).
8. Settings: language, village, map and data versions (with dates), emergency numbers 108 and 112.

## SCREENS (RESPONDER)
- Task list from the admin, sorted by services affected and time since the first report. Each task: map snippet, resident reports and photos, and three buttons: "Blocked", "Open", "Unable to check", with a note and photo.
- Works fully offline. The check is signed on the phone and carried to the hub by any phone.

## HUB SCREENS (ADMIN, desktop-first)
- Overview: settlements by status, services cut off, open needs, reports in the last 24 hours, responders and their last contact time.
- Map: all roads by status, filter by settlement, service or time.
- Reports: grouped by road, with trust level and conflict flags. Actions: assign responder, approve or reject a status change, merge duplicates, dismiss spam.
- Roads and services: edit roads and link each road to the services and settlements that depend on it. Preview what a status change affects.
- Needs: requests from settlements and service providers (food, medicine, transport, a patient to move), with owner and status.
- Restoration: a road returns to Open only after a responder check plus admin approval; services dependent on that road are listed for separate confirmation.
- People: enrol and remove responders and service providers (QR pairing).
- Audit log: every status change with who, when, what, and which device carried it.
- Data: map and routing versions, rainfall data date, translation review status, export and import of a backup file.

## OFFLINE ARCHITECTURE
### On-device storage
- Native Android app (Capacitor) with SQLite on the phone (`@capacitor-community/sqlite`). The app works fully from it.
- Data is an append-only log of records: reports, responder checks, admin approvals, needs. Each record has an ID, a device ID, the device clock time, a sequence number per device, and (for responders and admins) a signature. Records are never edited; a newer record supersedes an older one.
- Road status is computed from the log by the same rule code on the phone and the hub. The hub's computed status is the master copy; a phone shows its own computed status labelled "on this phone".

### Phone-to-phone sync (store and forward)
- Android Nearby Connections (Bluetooth and Wi-Fi Direct, no internet). iPhone support is not planned for the core (to validate).
- Pairing: both people open Share and tap "Find nearby". Each sees the other's village and short code and taps Accept. Then phones exchange the records the other lacks, using per-device sequence numbers.
- Every phone carries every record it has received until the hub has acknowledged it (the hub's acknowledgement list travels back the same way). Storage cap and oldest-first trimming: 50 MB of records (default, to validate).
- Responder and admin records are signed, so a phone that carries them cannot change them; the hub rejects records with a bad signature.
- Conflicts: two records about the same road never overwrite each other. Both are kept; the road shows Conflicting with the more cautious colour until a responder check settles it.
- Fallback: export and import a file (SD card or a cable) using the same format.

### Village hub
- A rugged laptop at the panchayat office running the same app in hub mode, plus a local Wi-Fi access point. Phones within range sync to it automatically.
- The hub holds the master copy: road status, reports, checks, needs, and road-to-service dependencies. It keeps a daily backup on a USB drive.
- Power: solar panel and battery. Sizing is to validate with a measurement of the actual laptop and router. More than one hub (for example, one per cluster of villages) syncs hub-to-hub when a responder carries a phone or file between them.

### Maps and routing
- Map: vector tiles built on a laptop before the monsoon from an OpenStreetMap extract of Goa (planetiler, PMTiles format), and installed on each phone and the hub. Tiles are never downloaded from the public OpenStreetMap tile servers.
- Coverage: North Goa district, zoom 8–16, which is 14,621 tiles (Sattari taluka alone: 5,908). Download size: to validate by building the real file; design budget 150 MB for map and routing together.
- Routing graph: built from the same OSM extract (roads, lengths, links to SaarthiLink road IDs), shipped as one file and searched on the phone (A*). Only roads that pass safety rule 3 are used.
- Update: once before the monsoon and again when the hub has a connection (Online extra), or by copying the new files from the hub to phones over local Wi-Fi.
- Checks: an automated test runs routing with all radios off, and the pre-monsoon checklist includes a manual flight-mode test on each phone.

### Alerts
- Hub to phones: over the hub's local Wi-Fi when a phone is in range.
- Phone to phone: alerts travel with records during sync and appear on arrival.
- Optional, to validate with the panchayat: a LoRa text-messaging radio (for example Meshtastic on 865–867 MHz) between the hub and cut-off settlements, or satellite messaging through authorised channels only (private satellite devices are restricted in India).

### Power
- Phones: each responder carries a power bank. The app works in battery saver mode, syncs only when another device is present, and never scans continuously.
- Hub: solar panel with battery backup (sizing to validate).

## REPORT TRUST (rule-based, runs on phone and hub)
- Weights: responder 3, resident with GPS near the road 2, other resident 1. Reports lose half their weight every 3 hours. A responder's "Blocked" counts as a check.
- Resident reports can never make a road Open. A responder's "Open" needs admin approval.
- Weighted "blocked" evidence of 2.5 or more shows the road red, marked "reported, not confirmed", before any check (caution first).
- Opposite reports where the smaller side has 40% or more of the larger side's weight: Conflicting.
- Duplicates are merged by the admin; spam is dismissed.

## ROAD-RISK MODEL (offline)
- Trained on a laptop using rainfall, terrain (slope, elevation, river crossings) and past closure records from the panchayat or PWD (availability to validate).
- Exported as a small model (decision tree or logistic regression) as a JSON file that runs on the phone and the hub with no server.
- Uses the latest downloaded rainfall data. No live predictions. Every risk badge shows the date of that data: "Risk: high (rain data 3 Aug)".
- Shown as a badge only. It never opens or closes a road or changes a route. Accuracy: to validate after the first season; no accuracy is claimed before then.

## ONLINE EXTRAS (optional, never needed for the core)
| Online extra | What it adds | When unavailable |
|---|---|---|
| Hub cloud backup and district view (Firebase) | District officials see all hubs | Hubs work alone; nothing changes for villages |
| Free-text assistant (Gemini) | Typed questions in any wording | Fixed question buttons answer from local data |
| SMS reports (gateway) | People on basic phones in areas with signal can text BLOCK or OPEN | Reports go through phones and the hub |
| Map, routing and rainfall updates | Newer files | Last installed version, with its date shown |
| Push notifications (FCM) | Alerts outside the hub's Wi-Fi | Alerts through the hub and phone-to-phone |

Not used anywhere: Google Translate, Ola Maps, Bhashini, the OSRM demo server, live Overpass or Nominatim queries.

## ERROR AND UX RULES
- No stack traces, error codes or technical terms. Plain language and one next step.
- Errors are logged on the device and copied to the hub during sync.
- Empty states explain what to do next. A screen with no data shows the last saved data and its time, never a blank.
- Max 3 cards per screen and 5 list items before "Show more".

## TECH STACK
- App: Next.js (static export), TypeScript, Tailwind, shadcn/ui, next-intl, Leaflet with protomaps-leaflet, Turf.js, packaged with Capacitor for Android.
- Storage: SQLite on phones and hub. Sync: Nearby Connections (Capacitor plugin) and HTTP over the hub's local Wi-Fi.
- Hub: the same app plus a small Node.js sync service on the laptop.
- Translation: IndicTrans2 on the hub laptop, before the monsoon only.
- ML: Python with scikit-learn on a laptop; model exported to JSON.
- Testing: Vitest, Playwright, and device tests in flight mode.

## ACCEPTANCE CRITERIA
- With flight mode on and no hub in range, a resident can open the app, see the last status, see the map, report, and see reachable help.
- A report made on phone A reaches the hub through phone B with no internet, and appears with its original time.
- A conflicting pair of reports shows Conflicting on the hub and on both phones.
- Routing never uses a road that is not responder-checked open.
- Every screen works in all four languages; every Konkani emergency string has a named reviewer and date.
- Works on a 360px Android phone and a 1440px hub screen with no horizontal scroll.
- No developer error text is visible in any state. WCAG 2.1 AA.
