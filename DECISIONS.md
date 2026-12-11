# Decisions

Choices made where SPEC.md was open or the environment forced a call. Newest last.

1. **SPEC.md source.** No SPEC.md existed; it was created verbatim from the product brief in the first message.
2. **Next.js 16 static export (`output: "export"`).** Capacitor needs a static `webDir`, and offline-first is easier when the whole shell is plain files the service worker can precache. Consequence: no Next.js server routes. Gemini, the SMS webhook, alert rules and ML inference run in Cloud Functions/Cloud Run, as the spec asks.
3. **Removed `cacheComponents` / `partialPrefetching`** from the scaffolded config. They are server-rendering features that a static export does not use.
4. **i18n routing:** `/[locale]/...` with `localePrefix: "always"`, static params for en/hi/mr/kok. `/` is a static page that redirects to the last language used (saved in localStorage) or English.
5. **Serwist without its Next.js plugin.** `@serwist/next` targets server builds. `scripts/build-sw.mjs` bundles `src/sw/sw.ts` with esbuild and runs `@serwist/build` `injectManifest` over `out/`.
6. *(Superseded by 19.)* **Gmail-style Material 3 look (requested by the user).** The spec allows only its 9 colour tokens, but Gmail uses extra surface colours. Material 3 surface roles (surface, surface container, secondary container, outline, outline variant) are built as `color-mix` tints of the spec tokens in `globals.css`, so no new hex values exist anywhere. `tokens.test.ts` enforces this.
7. *(Superseded by 19.)* **Font:** Roboto for Latin (Material's font) and Noto Sans Devanagari for Hindi, Marathi and Konkani, self-hosted with @fontsource so text renders offline. Google Sans is not licensed for redistribution.
8. **Bottom bar has 5 slots.** The spec asks for 4 items with Report in the centre; a true centre needs an odd number. Residents get Profile as the fifth slot. Staff get "More" there, which the spec already requires.
9. **"SMS only" network state** = the browser is online but `navigator.connection.effectiveType` is `slow-2g`, i.e. data is unusable but SMS still works. A browser cannot detect SMS capability directly.
10. **Sample mode.** With no `NEXT_PUBLIC_FIREBASE_*` config, the app runs on seed data in IndexedDB (`src/lib/data/seed.ts`) and a `DemoUplink` that "sends" whenever the browser is online. Place names are illustrative. In sample mode the role can be picked in Profile so every screen can be tried; with Firebase, roles come only from Auth custom claims.
11. **Road status rules** (`src/lib/status.ts`): verified status is the baseline; reports at or before the last check are "late" and never applied; newer reports are weighted by trust with a 3-hour half-life; opposing evidence with the minority at ≥40% of the majority is "conflicting"; ≥2.5 weighted "blocked" evidence shows red before a volunteer check (safety first). A newer volunteer report counts as a verification.
12. **Sync statuses:** `saved` = on the phone, `queued` = being sent, `synced`, `conflict` = server had a newer verified status. A failed send returns to `saved`. Outbox ids are reused as Firestore document ids, so retries never duplicate.
13. **Roles live in custom claims** (`role`, `villages`). Volunteer roster documents use `villageId` as the home village for rule checks.
14. **Java for the Firestore emulator.** This machine has Java 1.8; current firebase-tools need Java 21+. See PROGRESS.md for whether rules tests could run.
15. **Translations** for hi/mr/kok were written by the assistant and need review by native speakers, Konkani especially.
16. **Icons: Google Material Symbols (Outlined, Apache-2.0)**, the set Gmail uses, replacing Lucide at the user's request. `scripts/gen-icons.mjs` inlines only the ~70 icons the app uses into `src/components/icons/symbols.ts`: no icon font download, works offline. Active navigation shows the filled variant, as in Gmail.
17. *(Superseded by 19.)* **Dark blue for primary actions (user request).** Filled buttons, the Report FAB, the logo, the avatar and the PWA theme colour use the spec's dark blue #0D47A1; #1565C0 stays for map alternates, focus rings and tints. Tonal containers are saturated mixes of #1565C0 into #E3F2FD rather than greyish tints.
18. **"3 taps" for reporting** is counted on the Report screen: road → status → send. The photo/voice step is optional and sits on the same screen as Send.
19. **Imperium Networks theme (user request, replaces the SPEC.md blues).** Colours, fonts and shapes follow imperiumnetworks.in:
    - Colours: buttons are blue #0A5BC4 rather than Imperium purple (user request), taken from the water in the SaarthiLink logo. The Report button and avatar use a sky #0098D8 → #0A5BC4 → deep #003E9C gradient from the same water. The background is #F8F5FF, card borders #ECE6F7 and tints #E9D5FF. Headings are #0B0B12, body text #4A4A5A and muted text #6B6B7B.
    - Fonts: Outfit for headings, DM Sans for body text, Noto Sans Devanagari for hi, mr and kok. All are self-hosted through Fontsource.
    - Shapes: white cards with a hairline border and a soft purple shadow; pill buttons; a frosted white top bar and tab bar.
    - Road status colours (green, amber, red) are unchanged from SPEC.md and used only for status. Alternate roads on the map use periwinkle.
    - `src/theme/tokens.ts` is the full palette; `tokens.test.ts` checks that `globals.css` uses no other hex colour.
    - The app has no dark theme, so the shadcn `dark:` variant applies only under an explicit `.dark` class.
20. **Logo.** The user's artwork (`public/Saarthi Nature Logo with Children and Waves.png`) is the app logo. `public/logo.png` (256px, white made transparent) is shown beside the name, and `icon-192.png`/`icon-512.png` are padded on white for the home screen. The original 1.2 MB file is kept but left out of the offline precache.
