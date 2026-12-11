/** What the assistant server sends back. Shared by the app and the Cloud Function. */
export const ASSISTANT_LOCALES = ["en", "hi", "mr", "kok"] as const;
export type AssistantLocale = (typeof ASSISTANT_LOCALES)[number];

export interface AssistantRequest {
  question: string;
  locale: AssistantLocale;
  villageId: string;
}

export type AssistantReply =
  /** An answer written only from tool data. checkedAt is the oldest check behind it. */
  | { kind: "answer"; text: string; checkedAt: number | null; tools: string[] }
  /** The tools found nothing: the app shows the standard "no checked information" text. */
  | { kind: "noData" };

export const MAX_QUESTION_LENGTH = 500;

export function isAssistantReply(value: unknown): value is AssistantReply {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  if (v.kind === "noData") return true;
  return (
    v.kind === "answer" &&
    typeof v.text === "string" &&
    (v.checkedAt === null || typeof v.checkedAt === "number") &&
    Array.isArray(v.tools)
  );
}
