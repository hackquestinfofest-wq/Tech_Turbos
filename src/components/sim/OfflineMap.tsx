"use client";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import { edgePoints, type LatLng, type Pack, type SafePlace } from "@/lib/sim/pack";
import type { DangerZone } from "@/lib/sim/zones";

export interface MapPin {
  at: LatLng;
  label: string;
  kind: "me" | "sos" | "place";
  selected?: boolean;
  onClick?: () => void;
}

export interface OfflineMapProps {
  pack: Pack;
  center: LatLng;
  zoom?: number;
  zones?: DangerZone[];
  routes?: { points: LatLng[]; main: boolean }[];
  pins?: MapPin[];
  label: string;
  /** Text for each zone's tooltip */
  zoneLabel?: (z: DangerZone) => string;
  className?: string;
}

// Leaflet draws on a canvas, where CSS variables do not work.
const ROAD = ["#5C6BC0", "#7986CB", "#90A4AE", "#B0BEC5", "#CFD8DC", "#D7DCE0"];
const WIDTH = [3, 2.5, 2, 1.6, 1.1, 1];
const DANGER = "#C62828";
const NO_SIGNAL = "#6B6B7B";
const ROUTE = "#1565C0";
const PIN = { me: "#1565C0", sos: "#C62828", place: "#2E7D32" };

/** Road lines grouped by class (major roads) and by 0.1° cell (minor roads), built once per pack. */
function roadLines(pack: Pack) {
  const g = pack.graph;
  const major: LatLng[][][] = [[], [], [], []];
  const minor = new Map<string, LatLng[][]>();
  for (let e = 0; e < g.ea.length; e++) {
    const pts = edgePoints(g, e);
    if (g.cls[e] <= 3) major[g.cls[e]].push(pts);
    else {
      const key = `${Math.floor(pts[0][0] * 10)}:${Math.floor(pts[0][1] * 10)}`;
      minor.set(key, [...(minor.get(key) ?? []), pts]);
    }
  }
  return { major, minor: [...minor.values()] };
}

const cache = new WeakMap<Pack, ReturnType<typeof roadLines>>();

/**
 * A redraw, zoom step or mouse move can be queued just before a map is removed
 * (React mounts, removes and mounts again in development). Leaflet then draws on
 * a canvas that is gone and throws on clearRect. Skip drawing once it is gone.
 */
type CanvasDraw = Record<string, (this: { _ctx?: CanvasRenderingContext2D }, ...a: unknown[]) => unknown>;
const proto = L.Canvas.prototype as unknown as CanvasDraw & { __guarded?: boolean };
if (!proto.__guarded) {
  for (const name of ["_redraw", "_clear", "_draw", "_update", "_updatePoly", "_updateCircle", "_fillStroke", "_onClick", "_onMouseMove", "_handleMouseHover"]) {
    const original = proto[name];
    if (typeof original !== "function") continue;
    proto[name] = function (...a) {
      return this._ctx ? original.apply(this, a) : undefined;
    };
  }
  proto.__guarded = true;
}

export default function OfflineMap({ pack, center, zoom = 13, zones = [], routes = [], pins = [], label, zoneLabel, className }: OfflineMapProps) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const overlay = useRef<L.LayerGroup | null>(null);
  const centerRef = useRef<LatLng>(center);
  const zoomRef = useRef(zoom);

  useEffect(() => {
    if (!box.current) return;
    const renderer = L.canvas({ padding: 0.3 });
    const m = L.map(box.current, { preferCanvas: true, renderer, zoomControl: true, attributionControl: true, minZoom: 9, maxZoom: 18 });
    m.attributionControl.setPrefix(false).addAttribution("© OpenStreetMap contributors");
    m.setView(center, zoom);
    let lines = cache.get(pack);
    if (!lines) cache.set(pack, (lines = roadLines(pack)));
    const style = (cls: number): L.PolylineOptions => ({ renderer, color: ROAD[cls], weight: WIDTH[cls], interactive: false, smoothFactor: 1.5 });
    for (let cls = 3; cls >= 0; cls--) L.polyline(lines.major[cls], style(cls)).addTo(m);
    const minor = L.layerGroup(lines.minor.map((l) => L.polyline(l, style(4))));
    const sync = () => (m.getZoom() >= 13 ? minor.addTo(m) : minor.remove());
    m.on("zoomend", sync);
    sync();
    overlay.current = L.layerGroup().addTo(m);
    map.current = m;
    // A map built in a hidden tab, or before its box had a size, measures 0×0 and
    // then shows the wrong place. Re-measure whenever the box changes size.
    const box0 = box.current;
    let sized = box0.clientWidth > 0 && box0.clientHeight > 0;
    const fit = new ResizeObserver(() => {
      if (!box0.clientWidth || !box0.clientHeight) return;
      m.invalidateSize({ pan: false });
      // The first real size: put the wanted place back in the middle.
      if (!sized) m.setView(centerRef.current, zoomRef.current, { animate: false });
      sized = true;
    });
    fit.observe(box0);
    // Drawing is paused in a hidden tab: redraw when the tab comes back.
    const back = () => {
      if (document.visibilityState !== "visible" || !box0.clientWidth) return;
      m.invalidateSize({ pan: false });
      m.fire("moveend");
    };
    document.addEventListener("visibilitychange", back);
    return () => {
      fit.disconnect();
      document.removeEventListener("visibilitychange", back);
      m.off();
      m.stop();
      m.remove();
      map.current = null;
      overlay.current = null;
    };
    // The map is created once; later prop changes are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pack]);

  // Move only when the centre or zoom values change, so a re-render never undoes the user's panning.
  const [lat, lon] = center;
  useEffect(() => {
    centerRef.current = [lat, lon];
    zoomRef.current = zoom;
    map.current?.setView([lat, lon], zoom);
  }, [lat, lon, zoom]);

  useEffect(() => {
    const o = overlay.current;
    if (!o) return;
    o.clearLayers();
    for (const z of zones) {
      const c = z.type === "noSignal" ? NO_SIGNAL : DANGER;
      L.circle([z.lat, z.lon], { radius: z.radiusM, color: c, fillColor: c, fillOpacity: 0.18, weight: 2, dashArray: z.type === "noSignal" ? "6 6" : undefined })
        .bindTooltip(zoneLabel?.(z) ?? z.place)
        .addTo(o);
    }
    for (const r of routes) L.polyline(r.points, { color: ROUTE, weight: r.main ? 6 : 4, opacity: r.main ? 0.95 : 0.45 }).addTo(o);
    for (const p of pins) {
      const m = L.circleMarker(p.at, { radius: p.selected ? 11 : 8, color: "#FFFFFF", weight: 3, fillColor: PIN[p.kind], fillOpacity: 1 })
        .bindTooltip(p.label)
        .addTo(o);
      if (p.onClick) m.on("click", p.onClick);
    }
  }, [pack, zones, routes, pins, zoneLabel]);

  return <div ref={box} role="region" aria-label={label} className={className ?? "h-full w-full"} style={{ background: "#F4F8FC" }} />;
}

export type { SafePlace };
