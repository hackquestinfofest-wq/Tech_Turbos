import type { LatLng, RoadStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const STROKE: Record<RoadStatus, string> = {
  open: "stroke-status-open",
  blocked: "stroke-status-blocked",
  unverified: "stroke-status-unverified",
  conflicting: "stroke-status-unverified",
};

/**
 * Small drawing of one road for queue cards: works offline and costs no map
 * tiles. Unsure roads are dashed, as on the main map.
 */
export function RoadSnippet({ geometry, status, label, from, to }: { geometry: LatLng[]; status: RoadStatus; label: string; from: string; to: string }) {
  const lats = geometry.map((p) => p[0]);
  const lngs = geometry.map((p) => p[1]);
  const [minLat, maxLat, minLng, maxLng] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)];
  const W = 320;
  const H = 120;
  const pad = 18;
  // Fill the box along whichever side is the limit; keep north up and shapes true.
  const scale = Math.min((W - 2 * pad) / (maxLng - minLng || 0.001), (H - 2 * pad) / (maxLat - minLat || 0.001));
  const cx = (minLng + maxLng) / 2;
  const cy = (minLat + maxLat) / 2;
  const pts = geometry.map(([lat, lng]) => [W / 2 + (lng - cx) * scale, H / 2 - (lat - cy) * scale] as const);
  const path = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const [start, end] = [pts[0], pts[pts.length - 1]];
  const dashed = status === "unverified" || status === "conflicting";

  return (
    <figure className="overflow-hidden rounded-2xl border border-line bg-surface">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="block h-28 w-full">
        <polyline points={path} fill="none" className="stroke-background" strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
        <polyline points={path} fill="none" className={STROKE[status]} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dashed ? "10 8" : undefined} />
        <circle cx={start[0]} cy={start[1]} r={6} className="fill-background stroke-ink" strokeWidth={2.5} />
        <circle cx={end[0]} cy={end[1]} r={6} className="fill-ink" />
      </svg>
      <figcaption className="flex justify-between gap-3 border-t border-line bg-background px-3 py-2 text-base text-ink-muted">
        <span className="truncate">{from}</span>
        <span aria-hidden>→</span>
        <span className={cn("truncate text-right")}>{to}</span>
      </figcaption>
    </figure>
  );
}
