"""Build the offline Goa map pack from an OpenStreetMap (Overpass) download.

Usage: python -I scripts/build-goa-pack.py <roads.json> <places.json> <out-dir>

roads.json:  Overpass `way["highway"~...](area IN-GA); out tags geom;`
places.json: Overpass amenity/healthcare/place query, `out tags center;`

Output (in <out-dir>):
  roads.json  routing graph: nodes, edges with geometry, road names
  places.json safe places and village names
  meta.json   version, date, sizes, licence
Data (c) OpenStreetMap contributors, ODbL.
"""
import json
import math
import os
import sys
from collections import Counter
from datetime import date

Q = 100000  # coordinates stored as integers of 1e-5 degree (about 1 m)
CLASS = {"motorway": 0, "trunk": 0, "motorway_link": 0, "trunk_link": 0,
         "primary": 1, "primary_link": 1, "secondary": 2, "secondary_link": 2,
         "tertiary": 3, "tertiary_link": 3, "unclassified": 4, "residential": 4, "track": 5}


def metres(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * 6371000 * math.asin(math.sqrt(h))


def build_roads(raw):
    ways = [w for w in raw if w["tags"].get("highway") in CLASS and len(w.get("geometry", [])) > 1]
    key = lambda p: (round(p["lat"] * Q), round(p["lon"] * Q))
    use = Counter()
    for w in ways:
        pts = [key(p) for p in w["geometry"]]
        for i, k in enumerate(pts):
            use[k] += 2 if i in (0, len(pts) - 1) else 1
    node_id, nodes, names, name_id, edges = {}, [], [], {}, []

    def nid(k):
        if k not in node_id:
            node_id[k] = len(nodes)
            nodes.append(k)
        return node_id[k]

    for w in ways:
        t = w["tags"]
        label = t.get("name") or t.get("ref") or ""
        if label not in name_id:
            name_id[label] = len(names)
            names.append(label)
        pts = [key(p) for p in w["geometry"]]
        start = 0
        for i in range(1, len(pts)):
            if i == len(pts) - 1 or use[pts[i]] > 1:
                seg = pts[start:i + 1]
                length = sum(metres((seg[j][0] / Q, seg[j][1] / Q), (seg[j + 1][0] / Q, seg[j + 1][1] / Q)) for j in range(len(seg) - 1))
                mid = []  # inner points, delta-encoded from the previous point
                prev = seg[0]
                for p in seg[1:-1]:
                    mid += [p[0] - prev[0], p[1] - prev[1]]
                    prev = p
                edges.append([nid(seg[0]), nid(seg[-1]), round(length), CLASS[t["highway"]], name_id[label], mid])
                start = i
    flat = [c for n in nodes for c in n]
    return {"q": Q, "nodes": flat, "edges": edges, "names": names}


SAFE = {"hospital": "clinic", "clinic": "clinic", "doctors": "clinic", "centre": "clinic",
        "school": "shelter", "fire_station": "relay", "police": "relay", "assembly_point": "shelter"}


def build_places(raw):
    safe, villages = [], []
    for e in raw:
        t = e["tags"]
        lat = e.get("lat") or e.get("center", {}).get("lat")
        lon = e.get("lon") or e.get("center", {}).get("lon")
        name = t.get("name:en") or t.get("name")
        if lat is None or not name:
            continue
        kind = SAFE.get(t.get("amenity")) or SAFE.get(t.get("healthcare")) or SAFE.get(t.get("emergency"))
        row = [name, round(lat, 5), round(lon, 5)]
        if kind:
            safe.append([kind] + row)
        elif t.get("place") in ("city", "town", "village"):
            villages.append(row)
    return {"safe": safe, "villages": villages}


def main(roads_path, places_path, out):
    os.makedirs(out, exist_ok=True)
    roads = build_roads(json.load(open(roads_path, encoding="utf8"))["elements"])
    places = build_places(json.load(open(places_path, encoding="utf8"))["elements"])
    sizes = {}
    for name, data in (("roads.json", roads), ("places.json", places)):
        path = os.path.join(out, name)
        with open(path, "w", encoding="utf8") as f:
            json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        sizes[name] = os.path.getsize(path)
    meta = {"version": 1, "date": date.today().isoformat(), "area": "Goa",
            "source": "OpenStreetMap contributors (ODbL)", "sizes": sizes,
            "counts": {"nodes": len(roads["nodes"]) // 2, "edges": len(roads["edges"]),
                       "safePlaces": len(places["safe"]), "villages": len(places["villages"])}}
    with open(os.path.join(out, "meta.json"), "w", encoding="utf8") as f:
        json.dump(meta, f, indent=2)
    print(json.dumps(meta, indent=2))


if __name__ == "__main__":
    main(*sys.argv[1:4])
