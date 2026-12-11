/**
 * Who is using the app on this phone: role, village and user id.
 * With Firebase configured, role and villages come from Auth custom claims.
 * In sample mode the role can be picked in Profile (see DECISIONS.md).
 */
import { useSyncExternalStore } from "react";
import type { Role } from "./types";

export interface Session {
  uid: string | null;
  role: Role;
  villageId: string;
  /** Villages this user may manage or verify (from claims) */
  villages: string[];
  displayName: string | null;
}

const KEY = "sl-session";
const DEFAULT: Session = { uid: null, role: "resident", villageId: "shelwadi", villages: ["shelwadi"], displayName: null };

let session: Session = DEFAULT;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) session = { ...DEFAULT, ...JSON.parse(raw) };
  } catch {
    session = DEFAULT;
  }
}

export function getSession(): Session {
  load();
  return session;
}

export function setSession(patch: Partial<Session>) {
  load();
  session = { ...session, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(session));
  } catch {
    /* storage full or blocked: keep in memory */
  }
  for (const l of listeners) l();
}

export function useSession(): Session {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    getSession,
    () => DEFAULT,
  );
}

export const STAFF_ROLES: Role[] = ["volunteer", "village_admin", "super_admin", "viewer"];
export const ADMIN_ROLES: Role[] = ["village_admin", "super_admin"];

export function isAdmin(role: Role) {
  return ADMIN_ROLES.includes(role);
}
export function canVerify(role: Role) {
  return role === "volunteer" || isAdmin(role);
}
