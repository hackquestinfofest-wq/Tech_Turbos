/**
 * Firestore security rules, tested against the emulator: roles are enforced by
 * the database, not only hidden in the UI (SPEC.md › Admin panel › Roles).
 */
import { assertFails, assertSucceeds, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { addDoc, collection, deleteDoc, doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import { as, createEnv, report, road, seed } from "./helpers";

let env: RulesTestEnvironment;
let who: ReturnType<typeof as>;

beforeAll(async () => {
  env = await createEnv();
  who = as(env);
});
afterAll(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await seed(env, {
    "roads/r-shel": road(),
    "roads/r-kas": { ...road("kasarde"), name: "Kasarde road" },
    "reports/rep-1": report("res-1"),
    "facilities/f-ok": { villageId: "shelwadi", name: "PHC", type: "clinic", approved: true },
    "facilities/f-new": { villageId: "shelwadi", name: "Sub-centre", type: "clinic", approved: false, addedBy: "vol-1" },
    "volunteers/vol-1": { villageId: "shelwadi", villageIds: ["shelwadi"], name: "Asha", active: true },
    "alertRules/rule-1": { villageId: "shelwadi", kind: "conflict", enabled: true },
    "auditLog/au-1": { villageId: "shelwadi", actorUid: "adm-1", action: "status", at: 1 },
  });
});

describe("residents", () => {
  it("must be signed in (anonymously) to read roads", async () => {
    await assertFails(getDoc(doc(who.anon(), "roads/r-shel")));
    await assertSucceeds(getDoc(doc(who.resident(), "roads/r-shel")));
  });

  it("can file a report in their own name only", async () => {
    await assertSucceeds(setDoc(doc(who.resident(), "reports/rep-2"), report("res-1")));
    await assertFails(setDoc(doc(who.resident(), "reports/rep-3"), report("someone-else")));
  });

  it("cannot claim volunteer trust on a report", async () => {
    await assertFails(setDoc(doc(who.resident(), "reports/rep-4"), report("res-1", { reporterRole: "volunteer" })));
  });

  it("cannot change a road's status", async () => {
    await assertFails(updateDoc(doc(who.resident(), "roads/r-shel"), { verifiedStatus: "blocked", verifiedAt: 5_000, verifiedBy: "res-1" }));
  });

  it("can read their own report but not other people's", async () => {
    await assertSucceeds(getDoc(doc(who.resident("res-1"), "reports/rep-1")));
    await assertFails(getDoc(doc(who.resident("res-2"), "reports/rep-1")));
  });

  it("can ask for a route check, and cannot read the audit log", async () => {
    await assertSucceeds(addDoc(collection(who.resident(), "routeChecks"), { reporterUid: "res-1", roadIds: ["r-shel"], villageId: "shelwadi" }));
    await assertFails(getDoc(doc(who.resident(), "auditLog/au-1")));
  });

  it("only see approved facilities", async () => {
    await assertSucceeds(getDoc(doc(who.resident(), "facilities/f-ok")));
    await assertFails(getDoc(doc(who.resident(), "facilities/f-new")));
  });
});

describe("responders (role id volunteer)", () => {
  const check = (uid = "vol-1") => ({ verifiedStatus: "blocked", verifiedAt: 5_000, verifiedBy: uid, pendingOpenAt: null, pendingOpenBy: null });

  it("cannot open a road themselves", async () => {
    await assertFails(updateDoc(doc(who.volunteer(), "roads/r-shel"), { ...check(), verifiedStatus: "open" }));
  });

  it("can ask for a road to be opened, in their own name", async () => {
    await assertSucceeds(updateDoc(doc(who.volunteer(), "roads/r-shel"), { pendingOpenAt: 5_000, pendingOpenBy: "vol-1" }));
    await assertFails(updateDoc(doc(who.volunteer(), "roads/r-shel"), { pendingOpenAt: 5_000, pendingOpenBy: "vol-2" }));
  });

  it("can record a check on a road in their village", async () => {
    await assertSucceeds(updateDoc(doc(who.volunteer(), "roads/r-shel"), check()));
  });

  it("cannot check roads in other villages", async () => {
    await assertFails(updateDoc(doc(who.volunteer(), "roads/r-kas"), check()));
  });

  it("cannot sign a check with someone else's name", async () => {
    await assertFails(updateDoc(doc(who.volunteer(), "roads/r-shel"), check("vol-2")));
  });

  it("cannot edit other road details", async () => {
    await assertFails(updateDoc(doc(who.volunteer(), "roads/r-shel"), { ...check(), name: "Renamed" }));
  });

  it("can save a verification, which can never be edited", async () => {
    const v = { roadId: "r-shel", villageId: "shelwadi", volunteerUid: "vol-1", outcome: "open", at: 5_000 };
    await assertSucceeds(setDoc(doc(who.volunteer(), "verifications/ver-1"), v));
    await assertFails(updateDoc(doc(who.volunteer(), "verifications/ver-1"), { outcome: "blocked" }));
  });

  it("can suggest a facility but not approve one", async () => {
    await assertSucceeds(setDoc(doc(who.volunteer(), "facilities/f-2"), { villageId: "shelwadi", name: "School", type: "school", approved: false, addedBy: "vol-1" }));
    await assertFails(updateDoc(doc(who.volunteer(), "facilities/f-new"), { approved: true }));
  });

  it("cannot dismiss reports or change alert rules", async () => {
    await assertFails(updateDoc(doc(who.volunteer(), "reports/rep-1"), { dismissed: true }));
    await assertFails(updateDoc(doc(who.volunteer(), "alertRules/rule-1"), { enabled: false }));
  });
});

describe("village admins", () => {
  it("can mark roads, dismiss and assign reports in their village", async () => {
    const admin = who.villageAdmin();
    await assertSucceeds(updateDoc(doc(admin, "roads/r-shel"), { verifiedStatus: "open", verifiedAt: 6_000, verifiedBy: "adm-1" }));
    await assertSucceeds(updateDoc(doc(admin, "reports/rep-1"), { dismissed: true }));
    await assertSucceeds(updateDoc(doc(admin, "reports/rep-1"), { assignedTo: "vol-1" }));
  });

  it("cannot rewrite what a resident reported", async () => {
    await assertFails(updateDoc(doc(who.villageAdmin(), "reports/rep-1"), { status: "open" }));
  });

  it("cannot manage other villages", async () => {
    await assertFails(updateDoc(doc(who.villageAdmin(), "roads/r-kas"), { verifiedStatus: "open", verifiedAt: 6_000, verifiedBy: "adm-1" }));
  });

  it("cannot move a road to another village", async () => {
    await assertFails(updateDoc(doc(who.villageAdmin(), "roads/r-shel"), { villageId: "kasarde" }));
  });

  it("approve facilities and deactivate volunteers, but cannot change roles", async () => {
    const admin = who.villageAdmin();
    await assertSucceeds(updateDoc(doc(admin, "facilities/f-new"), { approved: true }));
    await assertSucceeds(updateDoc(doc(admin, "volunteers/vol-1"), { active: false }));
    await assertFails(updateDoc(doc(admin, "volunteers/vol-1"), { role: "village_admin" }));
  });

  it("can read the audit log, which nobody can change", async () => {
    await assertSucceeds(getDoc(doc(who.villageAdmin(), "auditLog/au-1")));
    await assertFails(updateDoc(doc(who.villageAdmin(), "auditLog/au-1"), { action: "x" }));
    await assertFails(deleteDoc(doc(who.superAdmin(), "auditLog/au-1")));
  });

  it("cannot write public alerts (Cloud Functions only)", async () => {
    await assertFails(setDoc(doc(who.villageAdmin(), "alerts/al-1"), { villageId: "shelwadi" }));
  });
});

describe("super admins and viewers", () => {
  it("super admins work in every village and can change roles", async () => {
    const sup = who.superAdmin();
    await assertSucceeds(updateDoc(doc(sup, "roads/r-kas"), { verifiedStatus: "blocked", verifiedAt: 7_000, verifiedBy: "sup-1" }));
    await assertSucceeds(updateDoc(doc(sup, "volunteers/vol-1"), { role: "village_admin" }));
    await assertSucceeds(setDoc(doc(sup, "villages/new"), { name: "Ambewadi" }));
  });

  it("only super admins add villages", async () => {
    await assertFails(setDoc(doc(who.villageAdmin(), "villages/new"), { name: "Ambewadi" }));
  });

  it("viewers can read reports but change nothing", async () => {
    const viewer = who.viewer();
    await assertSucceeds(getDoc(doc(viewer, "reports/rep-1")));
    await assertFails(updateDoc(doc(viewer, "reports/rep-1"), { dismissed: true }));
    await assertFails(updateDoc(doc(viewer, "roads/r-shel"), { verifiedStatus: "open", verifiedAt: 8_000, verifiedBy: "view-1" }));
  });
});

describe("user profiles", () => {
  it("cannot give yourself a role", async () => {
    await assertSucceeds(setDoc(doc(who.resident(), "users/res-1"), { language: "hi", villageId: "shelwadi" }));
    await assertFails(setDoc(doc(who.resident(), "users/res-1"), { language: "hi", role: "super_admin" }));
  });
});

describe("late changes (conflict records)", () => {
  const late = (uid: string, villageId = "shelwadi") => ({
    kind: "verification", roadId: "r-shel", villageId, claimed: "open", clientTimestamp: 1_000,
    deviceId: "dev-1", serverVerifiedAt: 5_000, detectedAt: 6_000, reporterUid: uid,
  });

  it("a volunteer keeps their own late check, which nobody can change or delete", async () => {
    await assertSucceeds(setDoc(doc(who.volunteer(), "conflicts/c-1"), late("vol-1")));
    await assertFails(updateDoc(doc(who.volunteer(), "conflicts/c-1"), { claimed: "blocked" }));
    await assertFails(deleteDoc(doc(who.superAdmin(), "conflicts/c-1")));
  });

  it("cannot be written in someone else's name, for another village, or by residents", async () => {
    await assertFails(setDoc(doc(who.volunteer(), "conflicts/c-2"), late("vol-2")));
    await assertFails(setDoc(doc(who.volunteer(), "conflicts/c-3"), late("vol-1", "kasarde")));
    await assertFails(setDoc(doc(who.resident(), "conflicts/c-4"), late("res-1")));
  });

  it("staff of the village can read them; residents cannot", async () => {
    await seed(env, { "conflicts/c-9": late("vol-1") });
    await assertSucceeds(getDoc(doc(who.villageAdmin(), "conflicts/c-9")));
    await assertSucceeds(getDoc(doc(who.viewer(), "conflicts/c-9")));
    await assertFails(getDoc(doc(who.resident(), "conflicts/c-9")));
  });
});

describe("reports carried by a courier file", () => {
  it("the first copy to arrive wins; a second copy cannot overwrite it", async () => {
    const carried = { ...report("carrier-1"), reporterRole: "unverified", source: "courier" };
    await assertSucceeds(setDoc(doc(who.resident("carrier-1"), "reports/rep-carried"), carried));
    await assertFails(setDoc(doc(who.resident("res-1"), "reports/rep-carried"), report("res-1")));
  });
});
