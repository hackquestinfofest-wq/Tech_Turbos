/**
 * Roles live in Firebase Auth custom claims ({ role, villages }), which the
 * Firestore rules read. Admins never set claims directly: they edit the
 * volunteers roster (guarded by the rules: only super admins may change
 * `role`), and this trigger mirrors the roster into claims.
 *
 * Invited volunteers are stored as `invite-<digits>` until they first sign in
 * with that phone number; linkInvite then moves the record to their uid.
 */
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { onDocumentWritten } from "firebase-functions/v2/firestore";
import { beforeUserSignedIn } from "firebase-functions/v2/identity";
import { logger } from "firebase-functions";

const ROLES = ["volunteer", "village_admin", "super_admin", "viewer"] as const;
type Role = (typeof ROLES)[number];

interface RosterEntry {
  role?: Role;
  villageIds?: string[];
  active?: boolean;
  invited?: boolean;
  phone?: string;
}

/** Claims for a roster entry: none when deactivated or not a known role. */
export function claimsFor(entry: RosterEntry | undefined): { role: Role; villages: string[] } | null {
  if (!entry || entry.active === false) return null;
  const role = entry.role ?? "volunteer";
  if (!ROLES.includes(role)) return null;
  return { role, villages: entry.villageIds ?? [] };
}

export const syncRoleClaims = onDocumentWritten("volunteers/{uid}", async (event) => {
  const uid = event.params.uid;
  if (uid.startsWith("invite-")) return; // not a real account yet
  const after = event.data?.after.exists ? (event.data.after.data() as RosterEntry) : undefined;
  try {
    await getAuth().setCustomUserClaims(uid, claimsFor(after));
    // Tell the app to refresh its token so the new role applies at once.
    await getFirestore().doc(`users/${uid}`).set({ claimsUpdatedAt: Date.now() }, { merge: true });
  } catch (error) {
    logger.error("Could not update role claims", { uid, error: String(error) });
    throw error;
  }
});

/** On first phone sign-in, turn a matching invite into the volunteer's own roster entry. */
export const linkInvite = beforeUserSignedIn(async (event) => {
  const phone = event.data?.phoneNumber;
  const uid = event.data?.uid;
  if (!phone || !uid) return;
  const db = getFirestore();
  const inviteRef = db.doc(`volunteers/invite-${phone.replace(/\D/g, "")}`);
  const invite = await inviteRef.get();
  if (!invite.exists) return;
  const entry = { ...(invite.data() as RosterEntry), invited: false };
  await db.runTransaction(async (tx) => {
    tx.set(db.doc(`volunteers/${uid}`), entry, { merge: true });
    tx.delete(inviteRef);
  });
  const claims = claimsFor(entry);
  return claims ? { customClaims: claims } : undefined;
});
