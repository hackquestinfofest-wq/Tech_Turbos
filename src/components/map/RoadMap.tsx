"use client";
import "leaflet/dist/leaflet.css";
import { MapContainer, Polyline, TileLayer } from "react-leaflet";
import { TILE_URL } from "@/lib/tiles";
import { tokens } from "@/theme/tokens";
import type { LatLng, Road, RoadStatus } from "@/lib/types";

// Leaflet writes SVG attributes, where CSS variables do not work: use the token values.
const COLOUR: Record<RoadStatus, string> = {
  blocked: tokens.blocked,
  open: tokens.open,
  unverified: tokens.unverified,
  conflicting: tokens.unverified,
};

export interface RoadMapProps {
  center: LatLng;
  roads: Road[];
  statusOf: (roadId: string) => RoadStatus;
  /** Alternate routes drawn in blue */
  alternates?: LatLng[][];
  onSelectRoad?: (road: Road) => void;
  label: string;
  zoom?: number;
  interactive?: boolean;
}

/** Leaflet map: blocked roads red, alternates blue, open green, unsure amber (dashed). */
export default function RoadMap({ center, roads, statusOf, alternates = [], onSelectRoad, label, zoom = 14, interactive = true }: RoadMapProps) {
  return (
    <div role="region" aria-label={label} className="h-full w-full overflow-hidden rounded-3xl">
      <MapContainer
        center={center}
        zoom={zoom}
        className="h-full w-full"
        scrollWheelZoom={false}
        dragging={interactive}
        zoomControl={interactive}
        attributionControl
      >
        <TileLayer url={TILE_URL} attribution="&copy; OpenStreetMap" maxZoom={18} />
        {alternates.map((line, i) => (
          <Polyline key={`alt-${i}`} positions={line} pathOptions={{ color: tokens.periwinkle, weight: 7, opacity: 0.85 }} />
        ))}
        {roads.map((road) => {
          const status = statusOf(road.id);
          return (
            <Polyline
              key={road.id}
              positions={road.geometry}
              pathOptions={{
                color: COLOUR[status],
                weight: status === "blocked" ? 7 : 5,
                dashArray: status === "unverified" || status === "conflicting" ? "8 8" : undefined,
              }}
              eventHandlers={onSelectRoad ? { click: () => onSelectRoad(road) } : undefined}
            />
          );
        })}
      </MapContainer>
    </div>
  );
}
