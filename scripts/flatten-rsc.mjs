// Next 16 static export writes segment prefetch payloads as nested folders
// (en/report/__next.$d$locale/report/__PAGE__.txt) but the client requests a
// flat name (en/report/__next.$d$locale.report.__PAGE__.txt). Static hosts and
// Capacitor do not map one to the other, so copy each file to its flat name.
import { copyFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

export function flattenRsc(root = "out") {
  let copied = 0;
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (!statSync(full).isDirectory()) continue;
      if (name.startsWith("__next.")) copied += flattenSegment(dir, full, name);
      else walk(full);
    }
  };
  const flattenSegment = (parent, dir, prefix) => {
    let n = 0;
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) n += flattenSegment(parent, full, `${prefix}.${name}`);
      else {
        copyFileSync(full, join(parent, `${prefix}.${name}`));
        n++;
      }
    }
    return n;
  };
  walk(root);
  return copied;
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}` || process.argv[1]?.endsWith("flatten-rsc.mjs")) {
  console.log(`Flattened ${flattenRsc()} prefetch files`);
}
