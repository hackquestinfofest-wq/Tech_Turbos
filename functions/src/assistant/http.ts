/**
 * POST /assistant  { question, locale, villageId }  →  AssistantReply
 *
 * Needs a Firebase ID token (residents get one from anonymous sign-in), so
 * the Gemini quota cannot be used from outside the app. Errors return only a
 * kind ("unavailable", "tooMany", "badRequest", "signIn"); details go to the
 * server log, never to the phone.
 */
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { logger } from "firebase-functions";
import { defineSecret, defineString } from "firebase-functions/params";
import { onRequest } from "firebase-functions/v2/https";
import { ASSISTANT_LOCALES, MAX_QUESTION_LENGTH, type AssistantRequest } from "../../../src/lib/assistant/types";
import { answerQuestion } from "./answer";
import { loadDataset } from "./dataset";
import { DEFAULT_MODEL, geminiModel, systemPrompt } from "./gemini";
import { runTool } from "./tools";

const GEMINI_API_KEY = defineSecret("GEMINI_API_KEY");
const GEMINI_MODEL = defineString("GEMINI_MODEL", { default: DEFAULT_MODEL });

/** Questions per person per hour. */
const HOURLY_LIMIT = 30;

export function parseRequest(body: unknown): AssistantRequest | null {
  const b = (body ?? {}) as Record<string, unknown>;
  const question = typeof b.question === "string" ? b.question.trim() : "";
  const locale = ASSISTANT_LOCALES.find((l) => l === b.locale);
  const villageId = typeof b.villageId === "string" ? b.villageId : "";
  if (!question || question.length > MAX_QUESTION_LENGTH || !locale || !/^[\w-]{1,64}$/.test(villageId)) return null;
  return { question, locale, villageId };
}

async function withinLimit(uid: string, now: number) {
  const ref = getFirestore().collection("assistantUsage").doc(uid);
  return getFirestore().runTransaction(async (tx) => {
    const doc = (await tx.get(ref)).data() as { hour?: number; count?: number } | undefined;
    const hour = Math.floor(now / 3_600_000);
    const count = doc?.hour === hour ? (doc.count ?? 0) : 0;
    if (count >= HOURLY_LIMIT) return false;
    tx.set(ref, { hour, count: count + 1, updatedAt: FieldValue.serverTimestamp() });
    return true;
  });
}

export const assistant = onRequest(
  { secrets: [GEMINI_API_KEY], cors: true, timeoutSeconds: 45, memory: "256MiB", maxInstances: 10 },
  async (req, res) => {
    if (req.method !== "POST") {
      res.status(405).json({ kind: "badRequest" });
      return;
    }
    const token = /^Bearer (.+)$/.exec(req.get("authorization") ?? "")?.[1];
    const uid = token ? await getAuth().verifyIdToken(token).then((d) => d.uid, () => null) : null;
    if (!uid) {
      res.status(401).json({ kind: "signIn" });
      return;
    }
    const input = parseRequest(req.body);
    if (!input) {
      res.status(400).json({ kind: "badRequest" });
      return;
    }
    try {
      const now = Date.now();
      if (!(await withinLimit(uid, now))) {
        res.status(429).json({ kind: "tooMany" });
        return;
      }
      const data = await loadDataset(getFirestore(), now);
      const village = data.villages.find((v) => v.id === input.villageId);
      const callModel = geminiModel({
        apiKey: GEMINI_API_KEY.value(),
        model: GEMINI_MODEL.value(),
        system: systemPrompt(input.locale, village?.name ?? input.villageId),
        fetch,
      });
      const ctx = { data, villageId: input.villageId, now, fetch };
      const reply = await answerQuestion(input.question, callModel, (name, args) => runTool(ctx, name, args));
      res.json(reply);
    } catch (error) {
      logger.error("assistant failed", { error: String(error), uid });
      res.status(503).json({ kind: "unavailable" });
    }
  },
);
