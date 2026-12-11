// Builds the service worker for the static export in ./out:
// 1. bundle src/sw/sw.ts with esbuild, 2. inject the precache manifest.
import { build } from "esbuild";
import { injectManifest } from "@serwist/build";
import { flattenRsc } from "./flatten-rsc.mjs";

console.log(`Flattened ${flattenRsc("out")} prefetch files`);

const swDest = "out/sw.js";

await build({
  entryPoints: ["src/sw/sw.ts"],
  bundle: true,
  format: "iife",
  minify: true,
  target: "es2020",
  outfile: swDest,
  define: { "process.env.NODE_ENV": '"production"' },
});

const { count, size, warnings } = await injectManifest({
  swSrc: swDest,
  swDest,
  globDirectory: "out",
  globPatterns: ["**/*.{html,js,css,woff2,json,svg,png,ico,webmanifest,txt}"],
  // Admin and sign-in pages are cached when first opened, not downloaded by every resident.
  globIgnores: ["sw.js", "Saarthi Nature Logo*", "*/admin/**", "*/signin/**", "**/examples/**", "**/*.map"],
  maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
});
for (const w of warnings) console.warn(w);
console.log(`Service worker: precached ${count} files (${(size / 1024).toFixed(0)} KB)`);
