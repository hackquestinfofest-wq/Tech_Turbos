"use client";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import { CircleMarker, MapContainer, Polyline, TileLayer, Tooltip, useMap } from "react-leaflet";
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
  /** The phone's GPS position, shown as a blue dot; the map moves there when it is first known. */
  you?: LatLng | null;
  youLabel?: string;
}

/** Leaflet map: blocked roads red, alternates blue, open green, unsure amber (dashed). */
/** Moves the map to the phone once, when its position first arrives, then leaves panning to the user. */
function GoTo({ at }: { at: LatLng }) {
  const map = useMap();
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    map.setView(at, map.getZoom(), { animate: false });
  }, [at, map]);
  return null;
}

export default function RoadMap({ center, roads, statusOf, alternates = [], onSelectRoad, label, zoom = 14, interactive = true, you, youLabel }: RoadMapProps) {
  return (
    <div role="region" aria-label={label} className="road-map h-full w-full overflow-hidden rounded-3xl">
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
        {you && <GoTo at={you} />}
        {you && <CircleMarker center={you} radius={22} interactive={false} pathOptions={{ stroke: false, fillColor: tokens.simPrimary, fillOpacity: 0.18 }} />}
        {you && (
          <CircleMarker center={you} radius={9} pathOptions={{ color: "#FFFFFF", weight: 3, fillColor: tokens.simPrimary, fillOpacity: 1 }}>
            {youLabel && <Tooltip permanent direction="top" offset={[0, -10]}>{youLabel}</Tooltip>}
          </CircleMarker>
        )}
        {alternates.map((line, i) => (
          <Polyline key={`alt-${i}`} positions={line} pathOptions={{ color: tokens.periwinkle, weight: 7, opacity: 0.85 }} />
        ))}
        {roads.map((road) => (
          <Polyline
            key={`case-${road.id}`}
            positions={road.geometry}
            interactive={false}
            pathOptions={{ color: "#FFFFFF", weight: statusOf(road.id) === "blocked" ? 11 : 9, opacity: 0.95, lineCap: "round" }}
          />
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
