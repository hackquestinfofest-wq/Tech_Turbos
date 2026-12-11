/// <reference lib="webworker" />
/**
 * Service worker (Serwist). Caches the app shell so SaarthiLink starts with no
 * signal after the first visit, and keeps map tiles for offline maps.
 * Built by scripts/build-sw.mjs after `next build`.
 */
import { CacheFirst, ExpirationPlugin, NetworkFirst, Serwist, StaleWhileRevalidate, type PrecacheEntry } from "serwist";

declare const self: ServiceWorkerGlobalScope & { __SW_MANIFEST: (PrecacheEntry | string)[] };

export const TILE_CACHE = "sl-map-tiles";

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  precacheOptions: { cleanURLs: true, directoryIndex: "index.html", ignoreURLParametersMatching: [/.*/] },
  skipWaiting: true,
  clientsClaim: true,
  runtimeCaching: [
    {
      // OpenStreetMap tiles: cache first, so a saved village map works offline.
      matcher: ({ url }) => url.hostname.endsWith("tile.openstreetmap.org"),
      handler: new CacheFirst({
        cacheName: TILE_CACHE,
        plugins: [new ExpirationPlugin({ maxEntries: 2000, maxAgeSeconds: 60 * 60 * 24 * 60 })],
      }),
    },
    {
      matcher: ({ request }) => request.mode === "navigate",
      handler: new NetworkFirst({ cacheName: "sl-pages", networkTimeoutSeconds: 3 }),
    },
    {
      matcher: ({ request }) => ["style", "script", "font", "image"].includes(request.destination),
      handler: new StaleWhileRevalidate({ cacheName: "sl-assets" }),
    },
  ],
  fallbacks: {
    entries: [{ url: "/en/", matcher: ({ request }) => request.mode === "navigate" }],
  },
});

serwist.addEventListeners();
