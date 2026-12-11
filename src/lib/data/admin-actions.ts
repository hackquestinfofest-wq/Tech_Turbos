/**
 * Admin actions. Each one changes the snapshot on the phone at once, writes an
 * audit entry, and goes through the outbox like every other write, so admins
 * on a weak connection are never blocked. The server enforces who may do what
 * (firestore.rules); these functions do not decide permissions.
 */
import { getDeviceId, newId } from "../device";
import { getSession } from "../session";
import type { AlertRule, Volunteer } from "./seed";
import type { Contact, ReportedStatus, Road, Role, Village } from "../types";
import { getState } from "./store";
import { audit, write } from "./write";

const actor = () => getSession().uid ?? getDeviceId();

/** Mark open / mark blocked by an admin. Marking open also approves a responder's pending check. */
export async function setRoadStatus(roadId: string, status: ReportedStatus) {
  const road = getState().snapshot.roads.find((r) => r.id === roadId);
  if (!road) return;
  const now = Date.now();
  const patch = { verifiedStatus: status, verifiedAt: now, verifiedBy: actor(), pendingOpenAt: null, pendingOpenBy: null };
  await write({
    kind: "roadUpdate",
    recordId: roadId,
    payload: { ...patch, villageId: road.villageId },
    clientTimestamp: now,
    apply: (s) => ({ ...s, roads: s.roads.map((r) => (r.id === roadId ? { ...r, ...patch } : r)) }),
    auditEntry: audit("status", roadId, road.villageId, road.verifiedStatus ?? "unverified", status),
  });
}

/** Turn down a responder's "open" check; the road keeps its current status. */
export async function rejectPendingOpen(roadId: string) {
  const road = getState().snapshot.roads.find((r) => r.id === roadId);
  if (!road) return;
  const patch = { pendingOpenAt: null, pendingOpenBy: null };
  await write({
    kind: "roadUpdate",
    recordId: roadId,
    payload: { ...patch, villageId: road.villageId },
    apply: (s) => ({ ...s, roads: s.roads.map((r) => (r.id === roadId ? { ...r, ...patch } : r)) }),
    auditEntry: audit("openRejected", roadId, road.villageId, "open", road.verifiedStatus ?? "unverified"),
  });
}

async function updateReports(ids: string[], patch: { assignedTo?: string; mergedInto?: string; dismissed?: boolean }, action: string, to?: string) {
  const reports = getState().snapshot.reports.filter((r) => ids.includes(r.id));
  for (const report of reports) {
    await write({
      kind: "reportUpdate",
      recordId: report.id,
      payload: patch,
      apply: (s) => ({ ...s, reports: s.reports.map((r) => (r.id === report.id ? { ...r, ...patch } : r)) }),
      auditEntry: audit(action, report.id, report.villageId, undefined, to),
    });
  }
}

export function assignVolunteer(reportIds: string[], volunteerUid: string) {
  return updateReports(reportIds, { assignedTo: volunteerUid }, "assign", volunteerUid);
}

/** Keeps the newest report of each group and folds the others into it. */
export function mergeDuplicates(keepId: string, duplicateIds: string[]) {
  return updateReports(duplicateIds.filter((id) => id !== keepId), { mergedInto: keepId }, "merge", keepId);
}

export function dismissReport(reportId: string) {
  return updateReports([reportId], { dismissed: true }, "dismiss", "spam");
}

export type RoadEdit = Pick<Road, "name" | "shortCode" | "from" | "to" | "serviceIds">;

export async function saveRoad(roadId: string, edit: RoadEdit) {
  const road = getState().snapshot.roads.find((r) => r.id === roadId);
  if (!road) return;
  const shortCode = edit.shortCode.trim().toUpperCase();
  const clean = { ...edit, name: edit.name.trim(), shortCode, from: edit.from.trim(), to: edit.to.trim() };
  await write({
    kind: "roadUpdate",
    recordId: roadId,
    // No timestamp conflict check for details: only status checks race.
    payload: { ...clean, villageId: road.villageId },
    clientTimestamp: Math.max(Date.now(), (road.verifiedAt ?? 0) + 1),
    apply: (s) => ({ ...s, roads: s.roads.map((r) => (r.id === roadId ? { ...r, ...clean } : r)) }),
    auditEntry: audit("roadEdit", roadId, road.villageId),
  });
}

export async function saveVillage(village: Village) {
  const exists = getState().snapshot.villages.some((v) => v.id === village.id);
  await write({
    kind: "villageUpdate",
    recordId: village.id,
    payload: { ...village },
    apply: (s) => ({
      ...s,
      villages: exists ? s.villages.map((v) => (v.id === village.id ? village : v)) : [...s.villages, village],
    }),
    auditEntry: audit(exists ? "villageEdit" : "villageAdd", village.id, village.id),
  });
}

export function newVillage(name: string, center: Village["center"]): Village {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return { id: `${slug || "village"}-${newId("v").slice(-4)}`, name: name.trim(), center, boundary: [], contacts: [] as Contact[] };
}

export async function setFacilityApproval(facilityId: string, approved: boolean) {
  const facility = getState().snapshot.facilities.find((f) => f.id === facilityId);
  if (!facility) return;
  const patch = { approved, rejected: !approved };
  await write({
    kind: "facilityUpdate",
    recordId: facilityId,
    payload: patch,
    apply: (s) => ({ ...s, facilities: s.facilities.map((f) => (f.id === facilityId ? { ...f, ...patch } : f)) }),
    auditEntry: audit(approved ? "approve" : "reject", facilityId, facility.villageId),
  });
}

/** Normalises an Indian mobile number to +91XXXXXXXXXX, or null if it is not one. */
export { normalisePhone } from "../phone";

export async function inviteVolunteer(name: string, phone: string, villageId: string) {
  const volunteer: Volunteer = {
    uid: `invite-${phone.replace(/\D/g, "")}`,
    name: name.trim(),
    phone,
    villageId,
    villageIds: [villageId],
    active: true,
    online: false,
    checksDone: 0,
    lastActiveAt: Date.now(),
    invited: true,
  };
  await write({
    kind: "volunteerUpdate",
    recordId: volunteer.uid,
    payload: { ...volunteer },
    apply: (s) => ({ ...s, volunteers: [...s.volunteers.filter((v) => v.uid !== volunteer.uid), volunteer] }),
    auditEntry: audit("invite", volunteer.uid, villageId, undefined, phone),
  });
  return volunteer;
}

export async function updateVolunteer(uid: string, patch: Partial<Pick<Volunteer, "active" | "villageIds" | "role">>) {
  const volunteer = getState().snapshot.volunteers.find((v) => v.uid === uid);
  if (!volunteer) return;
  const next = { ...patch, ...(patch.villageIds?.length ? { villageId: patch.villageIds[0] } : {}) };
  const action = patch.active === false ? "deactivate" : patch.active === true ? "activate" : patch.role ? "role" : "villages";
  await write({
    kind: "volunteerUpdate",
    recordId: uid,
    payload: next,
    apply: (s) => ({ ...s, volunteers: s.volunteers.map((v) => (v.uid === uid ? { ...v, ...next } : v)) }),
    auditEntry: audit(action, uid, volunteer.villageId, undefined, patch.role ?? patch.villageIds?.join(" ")),
  });
}

/** Changes a staff member's role. The server mirrors it into Auth claims (functions/src/roles.ts). */
export function setStaffRole(uid: string, role: Role) {
  return updateVolunteer(uid, { role });
}

export async function saveAlertRule(rule: AlertRule) {
  await write({
    kind: "alertRuleUpdate",
    recordId: rule.id,
    payload: { ...rule },
    apply: (s) => ({ ...s, alertRules: s.alertRules.map((r) => (r.id === rule.id ? rule : r)) }),
    auditEntry: audit("alertRule", rule.id, rule.villageId),
  });
}
