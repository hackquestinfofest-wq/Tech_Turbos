/**
 * The offline Goa map pack (public/packs/goa), built by scripts/build-goa-pack.py
 * from OpenStreetMap. Loaded once; the service worker keeps it for airplane mode.
 */
export type LatLng = [number, number];
export type PlaceKind = "clinic" | "shelter" | "relay";

export interface SafePlace {
  id: number;
  kind: PlaceKind;
  name: string;
  lat: number;
  lon: number;
}

export interface PackMeta {
  version: number;
  date: string;
  area: string;
  source: string;
  sizes: Record<string, number>;
}

/** Road graph: nodes at junctions, edges with their inner points. */
export interface Graph {
  lat: Float64Array;
  lon: Float64Array;
  ea: Int32Array;
  eb: Int32Array;
  len: Float64Array;
  cls: Uint8Array;
  name: Int32Array;
  geom: number[][];
  names: string[];
  q: number;
  /** adjacency in compressed form: edges of node i are adjEdge[adjStart[i] .. adjStart[i+1]] */
  adjStart: Int32Array;
  adjEdge: Int32Array;
}

export interface RawRoads {
  q: number;
  nodes: number[];
  edges: [number, number, number, number, number, number[]][];
  names: string[];
}

export function decodeGraph(raw: RawRoads): Graph {
  const n = raw.nodes.length / 2;
  const m = raw.edges.length;
  const g: Graph = {
    lat: new Float64Array(n),
    lon: new Float64Array(n),
    ea: new Int32Array(m),
    eb: new Int32Array(m),
    len: new Float64Array(m),
    cls: new Uint8Array(m),
    name: new Int32Array(m),
    geom: new Array(m),
    names: raw.names,
    q: raw.q,
    adjStart: new Int32Array(n + 1),
    adjEdge: new Int32Array(m * 2),
  };
  for (let i = 0; i < n; i++) {
    g.lat[i] = raw.nodes[2 * i] / raw.q;
    g.lon[i] = raw.nodes[2 * i + 1] / raw.q;
  }
  const degree = new Int32Array(n);
  raw.edges.forEach(([a, b, len, cls, name, geom], e) => {
    g.ea[e] = a;
    g.eb[e] = b;
    g.len[e] = len;
    g.cls[e] = cls;
    g.name[e] = name;
    g.geom[e] = geom;
    degree[a]++;
    degree[b]++;
  });
  for (let i = 0; i < n; i++) g.adjStart[i + 1] = g.adjStart[i] + degree[i];
  const fill = g.adjStart.slice(0, n);
  for (let e = 0; e < m; e++) {
    g.adjEdge[fill[g.ea[e]]++] = e;
    g.adjEdge[fill[g.eb[e]]++] = e;
  }
  return g;
}

/** Every point of edge e, from node `from` to the other end. */
export function edgePoints(g: Graph, e: number, from = g.ea[e]): LatLng[] {
  const pts: LatLng[] = [[g.lat[g.ea[e]], g.lon[g.ea[e]]]];
  const d = g.geom[e];
  let la = Math.round(g.lat[g.ea[e]] * g.q);
  let lo = Math.round(g.lon[g.ea[e]] * g.q);
  for (let i = 0; i < d.length; i += 2) {
    la += d[i];
    lo += d[i + 1];
    pts.push([la / g.q, lo / g.q]);
  }
  pts.push([g.lat[g.eb[e]], g.lon[g.eb[e]]]);
  return from === g.ea[e] ? pts : pts.reverse();
}

export function decodePlaces(raw: { safe: [PlaceKind, string, number, number][] }): SafePlace[] {
  return raw.safe.map(([kind, name, lat, lon], id) => ({ id, kind, name, lat, lon }));
}

export interface Pack {
  meta: PackMeta;
  graph: Graph;
  places: SafePlace[];
}

let loading: Promise<Pack> | null = null;

/** Loads the pack once. Fails with "not installed" if the files are missing. */
export function loadPack(base = "/packs/goa"): Promise<Pack> {
  loading ??= (async () => {
    const get = async (f: string) => {
      const res = await fetch(`${base}/${f}`);
      if (!res.ok) throw new Error("pack-missing");
      return res.json();
    };
    const [meta, roads, places] = await Promise.all([get("meta.json"), get("roads.json"), get("places.json")]);
    return { meta, graph: decodeGraph(roads), places: decodePlaces(places) };
  })().catch((e) => {
    loading = null;
    throw e;
  });
  return loading;
}

/** Days since the pack was built. */
export function packAgeDays(meta: PackMeta, now = Date.now()): number {
  return Math.floor((now - Date.parse(meta.date)) / 86_400_000);
}
