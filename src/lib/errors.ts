/**
 * User-safe errors. The UI only ever shows one of these kinds (plain language
 * plus one next step). The real error goes to the error monitor.
 */
import type en from "../../messages/en.json";
import { logError } from "./monitor";

export type UserErrorKind = keyof (typeof en)["errors"];

/** Log the technical error and return the kind to show. */
export function handleError(error: unknown, kind: UserErrorKind, context?: Record<string, unknown>): UserErrorKind {
  logError(error, { userMessage: kind, ...context });
  return kind;
}
