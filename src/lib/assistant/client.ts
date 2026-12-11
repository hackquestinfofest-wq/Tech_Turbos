/**
 * Sends a question to the assistant Cloud Function. The phone never holds the
 * Gemini key: it sends only the question and the person's Firebase ID token.
 * Any failure becomes a plain kind, so no error text reaches the screen.
 */
import { getFirebase } from "../firebase/client";
import { isAssistantReply, type AssistantReply, type AssistantRequest } from "./types";

export type AskFailure = "unavailable" | "tooMany";
export type AskResult = { ok: true; reply: AssistantReply } | { ok: false; reason: AskFailure };

const TIMEOUT_MS = 30_000;

export function assistantUrl(): string | undefined {
  return process.env.NEXT_PUBLIC_ASSISTANT_URL || undefined;
}

async function idToken(): Promise<string | undefined> {
  const fb = getFirebase();
  if (!fb) return undefined;
  const { auth } = await fb;
  return auth.currentUser?.getIdToken().catch(() => undefined);
}

export async function askAssistant(request: AssistantRequest, fetchFn: typeof fetch = fetch): Promise<AskResult> {
  const url = assistantUrl();
  if (!url || (typeof navigator !== "undefined" && !navigator.onLine)) return { ok: false, reason: "unavailable" };
  try {
    const token = await idToken();
    const response = await fetchFn(url, {
      method: "POST",
      headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.status === 429) return { ok: false, reason: "tooMany" };
    if (!response.ok) return { ok: false, reason: "unavailable" };
    const json: unknown = await response.json();
    return isAssistantReply(json) ? { ok: true, reply: json } : { ok: false, reason: "unavailable" };
  } catch {
    return { ok: false, reason: "unavailable" };
  }
}
