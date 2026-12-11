import { edgePoints, type Graph, type LatLng, type SafePlace } from "./pack";
import { floods, inZone, metres, type DangerZone } from "./zones";

export type Mode = "car" | "bike" | "foot";

/** km/h by road class: 0 highway, 1 primary, 2 secondary, 3 tertiary, 4 minor, 5 track */
const SPEED: Record<Mode, number[]> = {
  car: [50, 40, 35, 30, 20, 10],
  bike: [15, 15, 15, 15, 12, 8],
  foot: [4.5, 4.5, 4.5, 4.5, 4.5, 4],
};

export interface Step {
  road: string;
  metres: number;
}

export interface Route {
  place: SafePlace;
  seconds: number;
  metres: number;
  points: LatLng[];
  steps: Step[];
  /** The route passes near a flood-prone zone: it may flood before the user arrives. */
  floodWarning: boolean;
}

/** Nearest graph node to a point (linear scan, ~1 ms for Goa). */
export function nearestNode(g: Graph, p: LatLng): { node: number; metres: number } {
  let best = -1;
  let bestD = Infinity;
  const cos = Math.cos((p[0] * Math.PI) / 180);
  for (let i = 0; i < g.lat.length; i++) {
    const dla = g.lat[i] - p[0];
    const dlo = (g.lon[i] - p[1]) * cos;
    const d = dla * dla + dlo * dlo;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return { node: best, metres: best < 0 ? Infinity : metres(p, [g.lat[best], g.lon[best]]) };
}

const snapCache = new WeakMap<Graph, Map<number, number[]>>();

/** Graph node -> safe places that sit within 1 km of it. */
function placeNodes(g: Graph, places: SafePlace[]): Map<number, number[]> {
  let map = snapCache.get(g);
  if (map) return map;
  map = new Map();
  for (const p of places) {
    const { node, metres: d } = nearestNode(g, [p.lat, p.lon]);
    if (d > 1000) continue;
    map.set(node, [...(map.get(node) ?? []), p.id]);
  }
  snapCache.set(g, map);
  return map;
}

/** Minimal binary heap of [cost, node]. */
class Heap {
  private a: [number, number][] = [];
  get size() {
    return this.a.length;
  }
  push(x: [number, number]) {
    const a = this.a;
    a.push(x);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p][0] <= a[i][0]) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop(): [number, number] {
    const a = this.a;
    const top = a[0];
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let s = i;
        if (l < a.length && a[l][0] < a[s][0]) s = l;
        if (r < a.length && a[r][0] < a[s][0]) s = r;
        if (s === i) break;
        [a[s], a[i]] = [a[i], a[s]];
        i = s;
      }
    }
    return top;
  }
}

export interface FindOptions {
  mode: Mode;
  limit?: number;
  maxSeconds?: number;
  /** Only these places (for a control-room reply); default all */
  only?: number[];
}

/**
 * Nearest reachable safe places by travel time, never using a blocked edge.
 * Returns [] when the user is more than 2 km from any road.
 */
export function findRoutes(
  g: Graph,
  from: LatLng,
  places: SafePlace[],
  blocked: Uint8Array,
  zones: DangerZone[],
  { mode, limit = 3, maxSeconds = 6 * 3600, only }: FindOptions,
): Route[] {
  const start = nearestNode(g, from);
  if (start.metres > 2000) return [];
  const byNode = placeNodes(g, places);
  const wanted = only ? new Set(only) : null;
  const cost = new Float64Array(g.lat.length).fill(Infinity);
  const via = new Int32Array(g.lat.length).fill(-1);
  const heap = new Heap();
  const walk = (start.metres / 1000 / SPEED.foot[0]) * 3600;
  cost[start.node] = walk;
  heap.push([walk, start.node]);
  const found: { place: SafePlace; node: number }[] = [];
  const done = new Set<number>();
  while (heap.size && found.length < limit) {
    const [c, n] = heap.pop();
    if (c > cost[n]) continue;
    if (c > maxSeconds) break;
    for (const id of byNode.get(n) ?? []) {
      if (done.has(id) || (wanted && !wanted.has(id))) continue;
      done.add(id);
      found.push({ place: places[id], node: n });
    }
    for (let k = g.adjStart[n]; k < g.adjStart[n + 1]; k++) {
      const e = g.adjEdge[k];
      if (blocked[e]) continue;
      const m = g.ea[e] === n ? g.eb[e] : g.ea[e];
      const nc = c + (g.len[e] / 1000 / SPEED[mode][g.cls[e]]) * 3600;
      if (nc < cost[m]) {
        cost[m] = nc;
        via[m] = e;
        heap.push([nc, m]);
      }
    }
  }
  return found.slice(0, limit).map(({ place, node }) => build(g, from, start.node, node, via, cost[node], place, zones));
}

function build(g: Graph, from: LatLng, startNode: number, end: number, via: Int32Array, seconds: number, place: SafePlace, zones: DangerZone[]): Route {
  const edges: number[] = [];
  for (let n = end; n !== startNode; ) {
    const e = via[n];
    edges.push(e);
    n = g.ea[e] === n ? g.eb[e] : g.ea[e];
  }
  edges.reverse();
  const points: LatLng[] = [from];
  const steps: Step[] = [];
  let total = 0;
  let at = startNode;
  for (const e of edges) {
    points.push(...edgePoints(g, e, at));
    at = g.ea[e] === at ? g.eb[e] : g.ea[e];
    total += g.len[e];
    const road = g.names[g.name[e]];
    const last = steps[steps.length - 1];
    if (last && last.road === road) last.metres += g.len[e];
    else steps.push({ road, metres: g.len[e] });
  }
  points.push([place.lat, place.lon]);
  const floodZones = zones.filter(floods);
  const floodWarning = points.some((p) => floodZones.some((z) => inZone(p, z, 500)));
  return { place, seconds: Math.round(seconds), metres: Math.round(total), points, steps, floodWarning };
}
