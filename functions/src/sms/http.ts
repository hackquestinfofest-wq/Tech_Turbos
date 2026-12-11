/**
 * POST /smsWebhook: called by the SMS gateway for every text sent to the
 * SaarthiLink number. Replies with JSON { reply } for the gateway to send back.
 *
 * TODO(launch): sending SMS in India needs DLT registration (TRAI): register
 * the sender ID and each reply text as a template with the gateway before go-live.
 * TODO(launch): map the chosen gateway's field names below if they differ.
 *
 * The gateway must send the shared secret in the "x-saarthilink-secret" header.
 * Each number can send 10 texts an hour.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { logger } from "firebase-functions";
import { defineSecret } from "firebase-functions/params";
import { onRequest } from "firebase-functions/v2/https";
import { normalisePhone } from "../../../src/lib/phone";
import { MAX_SMS_LENGTH, readSms } from "./fields";
import { handleSms } from "./handler";

const SMS_WEBHOOK_SECRET = defineSecret("SMS_WEBHOOK_SECRET");
const HOURLY_LIMIT = 10;

const hash = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 24);

function sameSecret(given: string | undefined, expected: string) {
  if (!given || !expected) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function withinLimit(senderId: string, now: number) {
  const db = getFirestore();
  const ref = db.collection("smsUsage").doc(senderId);
  return db.runTransaction(async (tx) => {
    const doc = (await tx.get(ref)).data() as { hour?: number; count?: number } | undefined;
    const hour = Math.floor(now / 3_600_000);
    const count = doc?.hour === hour ? (doc.count ?? 0) : 0;
    if (count >= HOURLY_LIMIT) return false;
    tx.set(ref, { hour, count: count + 1, updatedAt: FieldValue.serverTimestamp() });
    return true;
  });
}

export const smsWebhook = onRequest({ secrets: [SMS_WEBHOOK_SECRET], timeoutSeconds: 20, maxInstances: 5 }, async (req, res) => {
  if (req.method !== "POST" || !sameSecret(req.get("x-saarthilink-secret"), SMS_WEBHOOK_SECRET.value())) {
    res.status(401).json({});
    return;
  }
  const sms = readSms(req.body);
  if (!sms || sms.text.length > MAX_SMS_LENGTH) {
    res.status(400).json({});
    return;
  }
  try {
    const now = Date.now();
    const phone = normalisePhone(sms.from);
    const senderId = `sms-${hash(phone ?? sms.from)}`;
    if (!(await withinLimit(senderId, now))) {
      res.json({ reply: "" });
      return;
    }
    const db = getFirestore();
    const roads = (await db.collection("roads").get()).docs.map((d) => ({ id: d.id, ...d.data() }) as never);
    const result = await handleSms(
      {
        senderId,
        phone,
        text: sms.text,
        messageId: hash(sms.id ?? `${sms.from}|${sms.text}|${Math.floor(now / 60_000)}`),
        receivedAt: sms.receivedAt ?? now,
      },
      {
        roads,
        volunteerVillages: async (p) => {
          const found = await db.collection("volunteers").where("phone", "==", p).where("active", "==", true).limit(1).get();
          const v = found.docs[0]?.data() as { villageIds?: string[] } | undefined;
          return v ? (v.villageIds ?? []) : null;
        },
        saveReport: async (report) => {
          try {
            await db.collection("reports").doc(report.id).create(report);
            return "created";
          } catch (error) {
            if ((error as { code?: number }).code === 6) return "exists"; // ALREADY_EXISTS: the gateway retried
            throw error;
          }
        },
      },
    );
    res.json({ reply: result.reply });
  } catch (error) {
    logger.error("sms webhook failed", { error: String(error) });
    res.status(500).json({});
  }
});
