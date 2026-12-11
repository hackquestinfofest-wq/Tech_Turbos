/** Shared domain types. Coordinates are [lat, lng]. */
export type LatLng = [number, number];

export type RoadStatus = "open" | "blocked" | "unverified" | "conflicting";
export type ReportedStatus = "open" | "blocked";
/** What a resident saw, picked from fixed phrase buttons (no typing or voice needed). */
export type RoadCondition = "blocked" | "bridge" | "water" | "landslide" | "open";
export const CONDITIONS: RoadCondition[] = ["blocked", "bridge", "water", "landslide", "open"];
export type SyncStatus = "saved" | "queued" | "synced" | "conflict";
export type ReportSource = "app" | "sms" | "courier" | "nearby" | "hub";
/** Trust tiers from SPEC.md › ML: volunteer 3, GPS resident 2, unverified 1. */
export type ReporterRole = "volunteer" | "resident_gps" | "unverified";
export type Role = "resident" | "volunteer" | "village_admin" | "super_admin" | "viewer";
export type ServiceType = "clinic" | "school" | "pharmacy" | "transport";

export interface Contact {
  name: string;
  phone: string;
  role: string;
}

export interface Village {
  id: string;
  name: string;
  center: LatLng;
  boundary: LatLng[];
  contacts: Contact[];
}

export interface Road {
  id: string;
  villageId: string;
  name: string;
  /** Plain names used by SMS reports, e.g. "SHEL" */
  shortCode: string;
  from: string;
  to: string;
  geometry: LatLng[];
  /** Last status confirmed by a responder (blocked) or approved by an admin (open) */
  verifiedStatus: ReportedStatus | null;
  verifiedAt: number | null;
  verifiedBy: string | null;
  /** A responder marked the road open; it shows as open only after an admin approves */
  pendingOpenAt?: number | null;
  pendingOpenBy?: string | null;
  /** Ids of facilities this road gives access to */
  serviceIds: string[];
}

export interface Facility {
  id: string;
  villageId: string;
  type: ServiceType;
  name: string;
  location: LatLng;
  phone?: string;
  approved: boolean;
  /** Set when an admin turns down a volunteer's suggestion */
  rejected?: boolean;
  addedBy?: string;
}

export interface Report {
  id: string;
  roadId: string;
  villageId: string;
  status: ReportedStatus;
  condition?: RoadCondition;
  clientTimestamp: number;
  deviceId: string;
  syncStatus: SyncStatus;
  source: ReportSource;
  reporterRole: ReporterRole;
  reporterUid?: string;
  gps?: LatLng;
  photo?: string;
  voiceNote?: string;
  note?: string;
  /** Admin actions */
  dismissed?: boolean;
  mergedInto?: string;
  assignedTo?: string;
}

export interface Verification {
  id: string;
  roadId: string;
  villageId: string;
  volunteerUid: string;
  outcome: ReportedStatus | "unable";
  note?: string;
  at: number;
  deviceId: string;
}

export interface AlternateRoute {
  id: string;
  fromVillageId: string;
  toPlace: string;
  /** Road ids used, in order */
  roadIds: string[];
  geometry: LatLng[];
  villagesPassed: string[];
}

export interface StatusAlert {
  id: string;
  villageId: string;
  roadId: string;
  kind: "blocked" | "opened" | "conflict" | "unverified";
  at: number;
}

export interface AuditEntry {
  id: string;
  villageId: string;
  actorUid: string;
  actorName: string;
  action: string;
  target: string;
  from?: string;
  to?: string;
  at: number;
}

/**
 * A change that reached the server after a newer verified check (SPEC.md ›
 * OFFLINE AND SYNC: conflicts are kept, not discarded). It is stored for
 * review and never applied over the newer check.
 */
export interface ConflictRecord {
  id: string;
  kind: "roadUpdate" | "verification";
  roadId: string;
  villageId: string;
  /** What the late change said */
  claimed: string;
  clientTimestamp: number;
  deviceId: string;
  /** When the newer check on the server was made */
  serverVerifiedAt: number;
  detectedAt: number;
  reporterUid: string | null;
}
