/**
 * Demo data used when no Firebase project is configured, and as the first
 * offline snapshot. Place names are illustrative (see DECISIONS.md).
 */
import type {
  AlternateRoute,
  AuditEntry,
  ConflictRecord,
  Facility,
  Report,
  Road,
  Role,
  StatusAlert,
  Verification,
  Village,
} from "../types";

const H = 60 * 60 * 1000;
const M = 60 * 1000;

export interface Volunteer {
  uid: string;
  name: string;
  phone: string;
  villageId: string;
  villageIds: string[];
  active: boolean;
  online: boolean;
  checksDone: number;
  lastActiveAt: number;
  /** Staff role; volunteers by default. Mirrored into Auth custom claims by a Cloud Function. */
  role?: Role;
  /** Invited by phone but not signed in yet */
  invited?: boolean;
}

export interface AlertRule {
  id: string;
  villageId: string;
  kind: "blocked_longer_than" | "conflict" | "service_cut";
  minutes: number;
  notify: ("admin" | "volunteers" | "residents")[];
  escalateAfterMinutes: number;
  escalateTo: string[];
  enabled: boolean;
}

export interface NotificationLogEntry {
  id: string;
  villageId: string;
  ruleId: string;
  roadId: string;
  sentTo: string;
  at: number;
  escalationLevel: number;
}

export interface Snapshot {
  villages: Village[];
  roads: Road[];
  facilities: Facility[];
  reports: Report[];
  verifications: Verification[];
  alerts: StatusAlert[];
  routes: AlternateRoute[];
  audit: AuditEntry[];
  volunteers: Volunteer[];
  alertRules: AlertRule[];
  notificationLog: NotificationLogEntry[];
  /** Late changes kept for review (staff only) */
  conflicts: ConflictRecord[];
}

const SHELWADI: [number, number] = [15.99, 73.7];
const SHEL: [number, number] = [16.01, 73.735];
const KASARDE: [number, number] = [16.012, 73.705];
const AMBEWADI: [number, number] = [15.985, 73.735];

export function createSeed(now = Date.now()): Snapshot {
  const villages: Village[] = [
    {
      id: "shelwadi",
      name: "Shelwadi",
      center: SHELWADI,
      boundary: [[15.983, 73.69], [15.998, 73.69], [15.998, 73.71], [15.983, 73.71]],
      contacts: [
        { name: "Gram Panchayat office", phone: "02364000000", role: "panchayat" },
        { name: "Sarpanch", phone: "9000000001", role: "sarpanch" },
      ],
    },
    {
      id: "kasarde",
      name: "Kasarde",
      center: KASARDE,
      boundary: [[16.006, 73.698], [16.018, 73.698], [16.018, 73.712], [16.006, 73.712]],
      contacts: [{ name: "Gram Panchayat office", phone: "02364000002", role: "panchayat" }],
    },
  ];

  const facilities: Facility[] = [
    { id: "f-phc", villageId: "shelwadi", type: "clinic", name: "Shel Primary Health Centre", location: [16.011, 73.737], phone: "02364000010", approved: true },
    { id: "f-school", villageId: "shelwadi", type: "school", name: "Shelwadi Zilla Parishad School", location: [15.991, 73.702], approved: true },
    { id: "f-pharmacy", villageId: "kasarde", type: "pharmacy", name: "Kasarde Medical Store", location: [16.013, 73.706], phone: "9000000020", approved: true },
    { id: "f-bus", villageId: "shelwadi", type: "transport", name: "Shel bus stand", location: [16.009, 73.734], approved: true },
    { id: "f-subcentre", villageId: "shelwadi", type: "clinic", name: "Ambewadi health sub-centre", location: [15.986, 73.734], approved: false, addedBy: "vol-asha" },
  ];

  const roads: Road[] = [
    { id: "r-shel", villageId: "shelwadi", name: "Shelwadi–Shel main road", shortCode: "SHEL", from: "Shelwadi", to: "Shel",
      geometry: [SHELWADI, [15.997, 73.712], [16.004, 73.724], SHEL],
      verifiedStatus: "blocked", verifiedAt: now - 2 * H, verifiedBy: "vol-asha", pendingOpenAt: now - 40 * M, pendingOpenBy: "vol-ravi", serviceIds: ["f-phc", "f-bus"] },
    { id: "r-bridge", villageId: "shelwadi", name: "River bridge road", shortCode: "BRIDGE", from: "Shelwadi", to: "Ambewadi",
      geometry: [SHELWADI, [15.988, 73.712], [15.986, 73.724], AMBEWADI],
      verifiedStatus: "open", verifiedAt: now - 9 * H, verifiedBy: "vol-ravi", serviceIds: ["f-subcentre"] },
    { id: "r-kasarde", villageId: "shelwadi", name: "Kasarde ghat road", shortCode: "KASARDE", from: "Shelwadi", to: "Kasarde",
      geometry: [SHELWADI, [15.998, 73.701], [16.006, 73.703], KASARDE],
      verifiedStatus: "open", verifiedAt: now - 1 * H, verifiedBy: "vol-ravi", serviceIds: ["f-pharmacy"] },
    { id: "r-kasarde-shel", villageId: "kasarde", name: "Kasarde–Shel road", shortCode: "KSHEL", from: "Kasarde", to: "Shel",
      geometry: [KASARDE, [16.013, 73.715], [16.012, 73.726], SHEL],
      verifiedStatus: "open", verifiedAt: now - 3 * H, verifiedBy: "vol-ravi", serviceIds: ["f-phc"] },
    { id: "r-ambe-shel", villageId: "shelwadi", name: "Ambewadi–Shel road", shortCode: "AMBE", from: "Ambewadi", to: "Shel",
      geometry: [AMBEWADI, [15.993, 73.737], [16.002, 73.737], SHEL],
      verifiedStatus: "open", verifiedAt: now - 6 * H, verifiedBy: "vol-asha", serviceIds: ["f-phc"] },
    { id: "r-school", villageId: "shelwadi", name: "School lane", shortCode: "SCHOOL", from: "Shelwadi", to: "School",
      geometry: [SHELWADI, [15.9905, 73.701], [15.991, 73.702]],
      verifiedStatus: "open", verifiedAt: now - 30 * M, verifiedBy: "vol-asha", serviceIds: ["f-school"] },
  ];

  const report = (p: Partial<Report> & Pick<Report, "id" | "roadId" | "status" | "clientTimestamp">): Report => ({
    villageId: "shelwadi", deviceId: "seed-device", syncStatus: "synced", source: "app", reporterRole: "resident_gps", ...p,
  });

  const reports: Report[] = [
    report({ id: "rep-1", roadId: "r-bridge", status: "blocked", clientTimestamp: now - 40 * M, gps: [15.988, 73.713] }),
    report({ id: "rep-2", roadId: "r-ambe-shel", status: "blocked", clientTimestamp: now - 50 * M }),
    report({ id: "rep-3", roadId: "r-ambe-shel", status: "open", clientTimestamp: now - 35 * M, reporterRole: "unverified", source: "sms" }),
    report({ id: "rep-4", roadId: "r-shel", status: "open", clientTimestamp: now - 5 * H, reporterRole: "unverified", source: "courier" }),
    report({ id: "rep-5", roadId: "r-bridge", status: "blocked", clientTimestamp: now - 38 * M, reporterRole: "unverified", source: "sms" }),
  ];

  const routes: AlternateRoute[] = [
    { id: "alt-kasarde", fromVillageId: "shelwadi", toPlace: "Shel", roadIds: ["r-kasarde", "r-kasarde-shel"],
      geometry: [...roads[2].geometry, ...roads[3].geometry.slice(1)], villagesPassed: ["Kasarde"] },
    { id: "alt-ambewadi", fromVillageId: "shelwadi", toPlace: "Shel", roadIds: ["r-bridge", "r-ambe-shel"],
      geometry: [...roads[1].geometry, ...roads[4].geometry.slice(1)], villagesPassed: ["Ambewadi"] },
  ];

  const alerts: StatusAlert[] = [
    { id: "al-1", villageId: "shelwadi", roadId: "r-shel", kind: "blocked", at: now - 2 * H },
    { id: "al-2", villageId: "shelwadi", roadId: "r-kasarde", kind: "opened", at: now - 1 * H },
    { id: "al-3", villageId: "shelwadi", roadId: "r-ambe-shel", kind: "conflict", at: now - 35 * M },
    { id: "al-4", villageId: "shelwadi", roadId: "r-school", kind: "opened", at: now - 30 * M },
  ];

  const audit: AuditEntry[] = [
    { id: "au-1", villageId: "shelwadi", actorUid: "vol-asha", actorName: "Asha Gawde", action: "status", target: "r-shel", from: "open", to: "blocked", at: now - 2 * H },
    { id: "au-2", villageId: "shelwadi", actorUid: "vol-ravi", actorName: "Ravi Naik", action: "status", target: "r-kasarde", from: "blocked", to: "open", at: now - 1 * H },
  ];

  const volunteers: Volunteer[] = [
    { uid: "vol-asha", name: "Asha Gawde", phone: "9000000101", villageId: "shelwadi", villageIds: ["shelwadi"], active: true, online: true, checksDone: 14, lastActiveAt: now - 20 * M },
    { uid: "vol-ravi", name: "Ravi Naik", phone: "9000000102", villageId: "shelwadi", villageIds: ["shelwadi", "kasarde"], active: true, online: false, checksDone: 9, lastActiveAt: now - 3 * H },
    { uid: "staff-meena", name: "Meena Desai", phone: "9000000103", villageId: "shelwadi", villageIds: ["shelwadi"], active: true, online: false, checksDone: 0, lastActiveAt: now - 26 * H, role: "viewer" },
  ];

  const verifications: Verification[] = [
    { id: "ver-1", roadId: "r-shel", villageId: "shelwadi", volunteerUid: "vol-asha", outcome: "blocked", at: now - 2 * H, deviceId: "seed" },
    { id: "ver-2", roadId: "r-kasarde", villageId: "shelwadi", volunteerUid: "vol-ravi", outcome: "open", at: now - 1 * H, deviceId: "seed" },
  ];

  const notificationLog: NotificationLogEntry[] = [
    { id: "nl-1", villageId: "shelwadi", ruleId: "rule-blocked-30", roadId: "r-shel", sentTo: "Panchayat admin", at: now - 90 * M, escalationLevel: 0 },
  ];

  const alertRules: AlertRule[] = [
    { id: "rule-blocked-30", villageId: "shelwadi", kind: "blocked_longer_than", minutes: 30, notify: ["admin"], escalateAfterMinutes: 60, escalateTo: ["Sarpanch", "Block office"], enabled: true },
    { id: "rule-conflict", villageId: "shelwadi", kind: "conflict", minutes: 0, notify: ["volunteers"], escalateAfterMinutes: 45, escalateTo: ["Sarpanch"], enabled: true },
  ];

  // A volunteer's check that reached the server after the admin's newer one.
  const conflicts: ConflictRecord[] = [
    { id: "ob-late-1", kind: "verification", roadId: "r-kasarde", villageId: "shelwadi", claimed: "blocked",
      clientTimestamp: now - 3 * H, deviceId: "dev-sample-volunteer", serverVerifiedAt: now - 1 * H, detectedAt: now - 40 * M, reporterUid: "vol-asha" },
  ];
  return { villages, roads, facilities, reports, verifications, alerts, routes, audit, volunteers, alertRules, notificationLog, conflicts };
}
