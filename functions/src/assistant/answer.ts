/**
 * One question, one grounded answer. The rules from SPEC.md are enforced here
 * in code, not left to the model:
 *  - the model must call a tool first;
 *  - if no tool returned any items, the reply is "noData" and the model's
 *    text is thrown away;
 *  - every answer carries the oldest last-checked time of the data behind it.
 */
import type { AssistantReply } from "../../../src/lib/assistant/types";
import type { CallModel, Content } from "./gemini";
import type { ToolResult } from "./tools";

export type RunTool = (name: string, args: Record<string, unknown>) => Promise<ToolResult>;

const MAX_ROUNDS = 4;
const MAX_TEXT = 1200;

export async function answerQuestion(question: string, callModel: CallModel, runTool: RunTool): Promise<AssistantReply> {
  const contents: Content[] = [{ role: "user", parts: [{ text: question }] }];
  const used: { name: string; result: ToolResult }[] = [];

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const reply = await callModel(contents, { mustUseTool: round === 0 });
    contents.push(reply);
    const calls = reply.parts.flatMap((p) => (p.functionCall ? [p.functionCall] : []));

    if (calls.length === 0) {
      const text = reply.parts.map((p) => p.text ?? "").join("").trim();
      return finish(text, used);
    }

    const results = await Promise.all(calls.map((c) => runTool(c.name, c.args ?? {})));
    calls.forEach((c, i) => used.push({ name: c.name, result: results[i] }));
    contents.push({
      role: "user",
      parts: calls.map((c, i) => ({
        functionResponse: {
          name: c.name,
          response: results[i].items.length ? { items: results[i].items } : { items: [], note: "No checked data." },
        },
      })),
    });
  }
  // The model kept calling tools without answering.
  return { kind: "noData" };
}

function finish(text: string, used: { name: string; result: ToolResult }[]): AssistantReply {
  const withData = used.filter((u) => u.result.items.length > 0);
  if (!text || withData.length === 0) return { kind: "noData" };
  const times = withData.map((u) => u.result.checkedAt).filter((t): t is number => t !== null);
  return {
    kind: "answer",
    text: text.slice(0, MAX_TEXT),
    checkedAt: times.length ? Math.min(...times) : null,
    tools: [...new Set(withData.map((u) => u.name))],
  };
}
