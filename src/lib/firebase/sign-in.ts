/**
 * Staff sign-in. Volunteers: phone number + SMS code. Panchayat admins: email
 * and password, then a code from an authenticator app (Firebase Auth TOTP MFA).
 * Errors are turned into user-safe kinds; the technical error is only logged.
 */
import type { ConfirmationResult, MultiFactorResolver } from "firebase/auth";
import { handleError, type UserErrorKind } from "../errors";
import { getFirebase } from "./client";

export type SignInResult = { ok: true } | { ok: false; error: UserErrorKind };

const WRONG_CODE = new Set(["auth/invalid-verification-code", "auth/code-expired", "auth/invalid-verification-id"]);
const WRONG_LOGIN = new Set(["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found", "auth/invalid-email"]);

function fail(error: unknown, context: string): SignInResult {
  const code = (error as { code?: string })?.code ?? "";
  const kind: UserErrorKind = WRONG_CODE.has(code) ? "wrongCode" : WRONG_LOGIN.has(code) ? "wrongLogin" : code === "auth/too-many-requests" ? "tooManyTries" : "signInFailed";
  return { ok: false, error: handleError(error, kind, { context }) };
}

async function auth() {
  const fb = getFirebase();
  if (!fb) throw new Error("Firebase is not configured");
  return (await fb).auth;
}

let pendingPhone: ConfirmationResult | null = null;
let pendingMfa: MultiFactorResolver | null = null;

/** Sends the SMS code. `buttonId` hosts the invisible reCAPTCHA Firebase needs. */
export async function sendPhoneCode(phoneE164: string, buttonId: string): Promise<SignInResult> {
  try {
    const a = await auth();
    const { RecaptchaVerifier, signInWithPhoneNumber } = await import("firebase/auth");
    const verifier = new RecaptchaVerifier(a, buttonId, { size: "invisible" });
    pendingPhone = await signInWithPhoneNumber(a, phoneE164, verifier);
    return { ok: true };
  } catch (error) {
    return fail(error, "sendPhoneCode");
  }
}

export async function confirmPhoneCode(code: string): Promise<SignInResult> {
  if (!pendingPhone) return { ok: false, error: "wrongCode" };
  try {
    await pendingPhone.confirm(code);
    pendingPhone = null;
    return { ok: true };
  } catch (error) {
    return fail(error, "confirmPhoneCode");
  }
}

/** Email + password. Returns "mfa" when the second step (authenticator code) is needed. */
export async function signInWithEmail(email: string, password: string): Promise<SignInResult | { ok: "mfa" }> {
  try {
    const a = await auth();
    const { signInWithEmailAndPassword, getMultiFactorResolver } = await import("firebase/auth");
    try {
      await signInWithEmailAndPassword(a, email, password);
      // Admin accounts must have a second factor; refuse ones that do not.
      if (!(await hasSecondFactor())) {
        await a.signOut();
        return { ok: false, error: "secondFactorMissing" };
      }
      return { ok: true };
    } catch (error) {
      if ((error as { code?: string }).code === "auth/multi-factor-auth-required") {
        pendingMfa = getMultiFactorResolver(a, error as Parameters<typeof getMultiFactorResolver>[1]);
        return { ok: "mfa" };
      }
      throw error;
    }
  } catch (error) {
    return fail(error, "signInWithEmail");
  }
}

async function hasSecondFactor() {
  const a = await auth();
  const { multiFactor } = await import("firebase/auth");
  return a.currentUser ? multiFactor(a.currentUser).enrolledFactors.length > 0 : false;
}

export async function confirmAuthenticatorCode(code: string): Promise<SignInResult> {
  if (!pendingMfa) return { ok: false, error: "wrongCode" };
  try {
    const { TotpMultiFactorGenerator } = await import("firebase/auth");
    const hint = pendingMfa.hints.find((h) => h.factorId === TotpMultiFactorGenerator.FACTOR_ID);
    if (!hint) return { ok: false, error: "secondFactorMissing" };
    await pendingMfa.resolveSignIn(TotpMultiFactorGenerator.assertionForSignIn(hint.uid, code));
    pendingMfa = null;
    return { ok: true };
  } catch (error) {
    return fail(error, "confirmAuthenticatorCode");
  }
}

/** Back to an anonymous resident session (startAuth signs in anonymously again). */
export async function signOutStaff() {
  try {
    await (await auth()).signOut();
  } catch (error) {
    handleError(error, "generic", { context: "signOut" });
  }
}
