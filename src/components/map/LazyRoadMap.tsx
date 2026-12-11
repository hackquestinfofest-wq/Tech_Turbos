"use client";
import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

/** Leaflet needs the browser, so the map loads on the client only. */
export const LazyRoadMap = dynamic(() => import("./RoadMap"), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full rounded-3xl bg-surface-container" />,
});
