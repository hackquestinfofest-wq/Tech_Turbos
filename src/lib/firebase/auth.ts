/**
 * Sign-in: residents are anonymous; volunteers use phone OTP; admins use
 * email + password with a second factor (TOTP), enforced by Firebase Auth MFA.
 * Role and villages are read from custom claims set by Cloud Functions.
 */
import type { Role } from "../types";
import { setSession } from "../session";
import { getFirebase } from "./client";

const ROLES: Role[] = ["volunteer", "village_admin", "super_admin", "viewer"];

export async function startAuth() {
  const fb = getFirebase();
  if (!fb) return;
  const { auth } = await fb;
  const { onIdTokenChanged, signInAnonymously } = await import("firebase/auth");
  onIdTokenChanged(auth, async (user) => {
    if (!user) {
      await signInAnonymously(auth).catch(() => undefined);
      return;
    }
    const token = await user.getIdTokenResult();
    const claimRole = token.claims.role as Role | undefined;
    const villages = (token.claims.villages as string[] | undefined) ?? [];
    setSession({
      uid: user.uid,
      role: claimRole && ROLES.includes(claimRole) ? claimRole : "resident",
      villages,
      displayName: user.displayName ?? user.phoneNumber ?? null,
      ...(villages[0] ? { villageId: villages[0] } : {}),
    });
  });
}
