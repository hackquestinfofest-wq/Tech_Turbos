/**
 * Gateways name their fields differently. These cover the common ones
 * (JSON or form posts): from / sender / msisdn, text / message / body,
 * id / messageId / sid, and an optional receivedAt in milliseconds.
 */
export const MAX_SMS_LENGTH = 480;

export interface RawSms {
  from: string;
  text: string;
  id?: string;
  receivedAt?: number;
}

const pick = (b: Record<string, unknown>, keys: string[]) => {
  for (const k of keys) {
    const v = b[k];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return undefined;
};

export function readSms(body: unknown): RawSms | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const from = pick(b, ["from", "sender", "msisdn", "From"]);
  const text = pick(b, ["text", "message", "body", "Body"]);
  if (!from || !text) return null;
  const id = pick(b, ["id", "messageId", "sid", "MessageSid"]);
  const at = Number(b.receivedAt);
  return { from, text, id, receivedAt: Number.isFinite(at) && at > 0 ? at : undefined };
}
