# SaarthiLink simulation: SOS, safe places, danger zones

A working simulation for presentations. A person presses SOS, their GPS position goes to
the control room (NDRF / district), the control room sends back roads to safe places, and the
phone shows those roads on the Goa map stored on the phone. Everything after the first visit works in airplane mode.

## Screens

| Path | Who | What |
|---|---|---|
| `/en/sos/` | Person in the field | Hold 3 seconds to send. GPS with accuracy, people count, injured flag. Shows the channel used, or "Saved on phone". Shows the control room's roads when they arrive. |
| `/en/safe/` | Person, before getting stuck | Nearest reachable clinics, shelters (schools) and relay points (police, fire), by travel time by car, bike or on foot. Spoken turn-by-turn guidance. |
| `/en/zones/` | Anyone entering the area | Danger zones on the map and as a list by distance, with type, source, date and reviewer. Warning within 500 m. |
| `/en/control/` | Control room (laptop) | Incoming SOS by priority (people, injured, time waiting), map, roads to the 3 nearest safe places, "Send these roads to the person". |

Also in Hindi (`/hi/`), Marathi (`/mr/`) and Konkani (`/kok/`). Header: large-text button, language, 112.

## Running the demo

1. Build once: `npm run build`
2. Start the hub on the laptop: `npm run hub` (port 8080; set `PORT` to change it)
3. Control room on the laptop: open `http://localhost:8080/en/control/`
4. SOS screen:
   - **Same laptop (simplest):** open `http://localhost:8080/en/sos/` in a second window. The browser asks for location; allow it.
   - **A phone on the same Wi-Fi:** open `http://<laptop-ip>:8080/en/sos/`. Phone browsers only give GPS to `https://` or `localhost` pages, so on a phone over plain `http` turn on **Practice mode** (a fixed position in Valpoi), or serve the hub over HTTPS.
5. Hold SOS for 3 seconds. In the control room, click the SOS, then "Send these roads to the person". The phone shows the roads within 5 seconds.

Without the hub (for example `npm run serve:out`), the control room and SOS screen still work in **the same browser**: this browser's storage stands in for the hub.

## Data on the phone

| Pack | Source | Size | Date |
|---|---|---|---|
| Goa road network (46,687 junctions, 56,610 road pieces) | OpenStreetMap contributors, ODbL, downloaded through Overpass | 3.2 MB | 2026-12-11 |
| Safe places: 512 clinics/hospitals, 199 schools as shelters, 57 police/fire relay points | OpenStreetMap, **not reviewed** | 53 KB | 2026-12-11 |
| Danger zones (7) | **Sample data invented for the demo**, placed on real roads. No reviewer. | in code | 2026-12-11 |

Rebuild the map pack: `python -I scripts/build-goa-pack.py roads.json places.json public/packs/goa` (the Overpass queries are in the script's header).
The service worker stores the pack on first visit. The home of each screen shows the data's date and age, and a "Check the data before you travel." banner after 7 days.

## SOS channels

| Channel | In this build | Needs |
|---|---|---|
| NavIC messaging | **Stub**: always "this phone does not have it", skipped without error | A phone and an Android API that can send NavIC messages. NavIC's messaging service is not known to accept messages from phones; to confirm. |
| Satellite messenger (Bluetooth) | **Stub**: always "no device connected" | A vendor and its SDK (for example Garmin inReach or ZOLEO, each needs a partner agreement). Not chosen yet. |
| LoRa via Bluetooth to the village hub | **Simulated** by the hub over Wi-Fi (`scripts/hub.mjs`) | A LoRa device (for example Meshtastic) set to India's licence-exempt 865–867 MHz band, and a native Android Bluetooth plugin. Band and device not confirmed yet. |
| 406 MHz beacon | **Status only**: "No beacon connected. Registration number: not set." The app never transmits through it. | A registered beacon (hardware). |
| Saved on phone | **Implemented**: kept on the phone and retried every 5 seconds | – |
| 112 | **Implemented**: always on screen as a call link | – |

The SOS packet is one line under 200 bytes, for example
`SL1|D|AB12CD|15.531235|74.137289|8|20260714T032509Z|4|1|37|a1b2c3d4`
(mode, id, latitude and longitude to 6 decimals, accuracy m, UTC time, people, injured, battery %, device).
Mode is `D` (demo: real GPS, simulated channel) or `T` (practice: fake position). This build never sends `S` (real SOS).
The control room's reply is also one short line, `SLR|AB12CD|512,88,140|20260714T040000Z`: the ids of up to 3 safe places. The phone works out the roads itself on its own map.

## Safety rules in the code

- Routes never use a road piece inside a danger zone (tested on a small graph and on the real Goa pack).
- The app never says a road is safe; screens say "Roads outside these zones are not checked."
- Every packet carries Demo or Practice; the control room shows the label.
- No screen says a rescue team will come.
- No error codes or raw errors on screen (browser test).

## Field test checklist

- [ ] **Phones with NavIC.** List the phone models (chipsets with NavIC/L5), and whether any Android API exposes NavIC messages. Record: model, Android version, result.
- [ ] **Satellite device.** Choose the device and vendor, get SDK access, pair one device by Bluetooth, send one practice packet. Record: device, plan, time to deliver.
- [ ] **LoRa range.** With two devices on 865–867 MHz (licence-exempt, confirm power limits): measure delivery from the hub at 0.5, 1, 2, 5 km, in the open, in forest, across a valley. Record: distance, terrain, delivered yes/no, time.
- [ ] **Airplane mode.** Install the app on Wi-Fi, open each screen once, turn on airplane mode, restart the phone, open SOS, Safe places, Danger zones. All must work.
- [ ] **GPS.** Under tree cover and in a valley: time to first fix and reported accuracy.
- [ ] **Danger zones.** Replace the sample zones with data that has a source and a reviewing authority (district disaster management, WRD, PWD).
- [ ] **Safe places.** Have the panchayat confirm which schools are designated shelters.

## Using the dev server

With `npm run dev` (port 3000) running next to `npm run hub` (port 8080), every page uses the hub on port 8080, so the phone and the control room can be in different browsers. Without the hub, each browser keeps its own queue and only tabs in the same browser see each other.

## Using the Android app with the laptop hub
1. On the laptop: `npm run hub`. It prints `On the phone, hub address: 192.168.x.x:8080`.
2. Phone and laptop on the same Wi-Fi. If Windows asks whether Node.js may use the network, allow it on private networks.
3. In the app, open SOS (or Control room), scroll to "Village hub address", type that address and tap Connect.
4. Open the control room on the laptop at `http://localhost:8080/en/control/`. SOS calls from the phone appear there.

If the phone still cannot reach the laptop: event and campus Wi-Fi often stop devices talking to each other (use the phone's hotspot instead), and a firewall rule that blocks all inbound connections (for example one added by another tool's sandbox) blocks the hub too. `npm run hub` logs every request from another device, so you can see whether the phone gets through.
