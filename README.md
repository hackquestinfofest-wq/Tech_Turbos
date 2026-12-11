<p align="center">
  <img src="public/logo.png" alt="SaarthiLink logo" width="140" />
</p>

<h1 align="center">SaarthiLink</h1>

<p align="center">
  <strong>Road and service status for isolated villages, built to work with weak or no signal.</strong>
</p>

<p align="center">
  Next.js · TypeScript · Tailwind CSS · Firebase · Leaflet · Offline-first PWA · Capacitor
</p>

> **Simulation (for presentations):** SOS with exact GPS → control room (NDRF) → roads to safe places back to the phone, on an offline map of all of Goa. Run `npm run build`, then `npm run hub`, and open `http://localhost:8080/en/control/` and `http://localhost:8080/en/sos/`. Channels, data and the field test checklist: [`docs/SIMULATION.md`](docs/SIMULATION.md).

> **Status:** in active development. The resident app, offline reporting, volunteer verification, admin panel, AI assistant, SMS reporting and courier files are built; the road-risk model and alerts are being built next. See [`PROGRESS.md`](PROGRESS.md).

---

## What it is

In hilly and forest villages, a single landslide, flooded causeway or fallen tree can cut people off from the health centre, the school, the ration shop or the bus stand. News of a blocked road usually spreads by word of mouth, often too late and often wrong.

SaarthiLink gives every village one shared, trustworthy answer to a simple question: **"Can I get through today, and if not, which way should I go?"**

Residents report what they see in a few taps. Trusted village volunteers confirm it. Everyone sees the result on their phone, even when there is no mobile data.

## Who uses it

| Role | What they do |
| --- | --- |
| **Resident** | Checks whether roads are open, reports a blocked or cleared road, sees alternate roads and alerts. |
| **Volunteer** | Confirms or corrects reports for their village, so the status people see can be trusted. |
| **Village admin** | Manages the village's roads, facilities, volunteers and alert rules. |
| **Super admin** | Oversees all villages, roles, analytics and the audit log. |

## Key ideas

### Works without signal
The app is offline-first. The village's roads, statuses and map tiles are stored on the phone. A report made with no signal is saved on the phone and sent automatically when the connection returns. Each report shows clearly whether it is **saved on the phone**, **sending**, or **sent**.

### Status you can trust
A road's status is not just the latest message. SaarthiLink weighs each report by who sent it (a volunteer counts more than an anonymous report) and by how recent it is. Older reports fade over time. When reports disagree, the road is shown as **conflicting** instead of guessing. A volunteer's check always takes priority, and every status shows when it was last checked.

### Safety first
Several recent "blocked" reports turn a road red even before a volunteer confirms it, because sending people towards a dangerous road is worse than a short false alarm. Emergency numbers (108 ambulance, 112 emergency) are always one tap away.

### Simple for everyone
- Reporting takes three taps: choose the road, choose the status, send.
- Large text (16px minimum) and large touch targets (48px minimum).
- Status never relies on colour alone: each status has its own icon and label.
- Available in **English, Hindi, Marathi and Konkani**.

### Alternate roads
When a road is blocked, the app ranks the other ways to reach the same place by distance, travel time and how recently they were checked, and shows which services (health centre, school, bus stand) each road connects to.

### Many ways to send information
Data can travel even when the internet cannot:
- **Internet sync** through Firebase when there is signal.
- **SMS commands** such as `BLOCK <ROAD>` and `OPEN <ROAD>` for basic phones.
- **Courier bundles**: a file that one person carries from a connected area and loads into other phones.
- **Phone-to-phone and village hub** sharing, designed as pluggable layers.

### Assistant
A built-in assistant answers questions like "Is the road to the health centre open?" in plain language. It only answers from the app's own data, always shows when that data was last checked, and says so plainly when it does not know, instead of guessing.

## Screens

**Residents:** Home, Map, Report, Other roads, Alerts, Assistant, Profile.

**Volunteers and admins:** Verification queue, Dashboard, Reports, Roads and connections, Villages, Facilities, Volunteers, Alert rules, Analytics, Audit log, Roles.

The layout adapts from small phones (360px wide, with a bottom tab bar) up to large desktop screens (with a side menu).

## Design

The interface follows a clean, modern style: white cards with soft shadows, rounded pill buttons, and a frosted top bar, set in the Outfit and DM Sans typefaces. Buttons use the blue of the water in the SaarthiLink logo. Road status colours are fixed and used only for status: **green** for open, **amber** for unconfirmed or conflicting, **red** for blocked.

## Technology

| Area | Choice |
| --- | --- |
| App | Next.js (App Router, static export), React, TypeScript |
| Styling | Tailwind CSS, shadcn/ui, Google Material Symbols |
| Languages | next-intl (en, hi, mr, kok) |
| Maps | Leaflet with OpenStreetMap tiles cached for offline use, Turf for distances |
| Offline | Service worker (Serwist), IndexedDB outbox with sync engine |
| Backend | Firebase Authentication, Firestore with role-based security rules, Cloud Functions, Cloud Messaging |
| Mobile | Installable PWA, packaged for Android with Capacitor |
| Quality | Vitest unit tests, Firestore rules tests, Playwright end-to-end tests at five screen sizes |

## Privacy and security

- Roles (resident, volunteer, village admin, super admin) are enforced by Firestore security rules on the server, not just hidden in the interface.
- Every change made by volunteers and admins is written to an append-only audit log.
- API keys for the assistant and other services stay on the server and are never sent to the phone.
- Error messages are written for people, never raw technical errors.

## Project documents

- [`SPEC.md`](SPEC.md): the full product specification.
- [`DECISIONS.md`](DECISIONS.md): choices made during the build and why.
- [`PROGRESS.md`](PROGRESS.md): what has been built and tested so far, and what is left.
