// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { answerQuestion } from "./answer";
import type { CallModel, Content } from "./gemini";
import type { ToolResult } from "./tools";

const call = (name: string, args: Record<string, unknown> = {}): Content => ({
  role: "model",
  parts: [{ functionCall: { name, args } }],
});
const say = (text: string): Content => ({ role: "model", parts: [{ text }] });

function scripted(...turns: Content[]): CallModel {
  const queue = [...turns];
  return vi.fn(async () => queue.shift() ?? say("…"));
}

const EMPTY: ToolResult = { items: [], checkedAt: null };

describe("answerQuestion", () => {
  it("refuses when the tools return no data, and drops the model's own text", async () => {
    const model = scripted(call("get_road_status", { road: "Moon road" }), say("Moon road is open and safe."));
    const reply = await answerQuestion("Is Moon road open?", model, async () => EMPTY);
    expect(reply).toEqual({ kind: "noData" });
  });

  it("refuses when the model answers without calling any tool", async () => {
    const model = scripted(say("Yes, the school is open today."));
    const reply = await answerQuestion("Is school open?", model, async () => EMPTY);
    expect(reply).toEqual({ kind: "noData" });
  });

  it("refuses when every tool fails or finds nothing", async () => {
    const model = scripted(
      { role: "model", parts: [{ functionCall: { name: "find_nearby_places", args: {} } }, { functionCall: { name: "nope", args: {} } }] },
      say("There is a clinic 2 km away."),
    );
    expect(await answerQuestion("clinic?", model, async () => EMPTY)).toEqual({ kind: "noData" });
  });

  it("asks the model to use a tool on the first turn only", async () => {
    const model = scripted(call("get_road_status"), say("Shel road is blocked."));
    await answerQuestion("Shel?", model, async () => ({ items: [{ road: "Shel" }], checkedAt: 1 }));
    expect((model as ReturnType<typeof vi.fn>).mock.calls.map((c) => c[1])).toEqual([{ mustUseTool: true }, { mustUseTool: false }]);
  });

  it("answers from tool data with the oldest last-checked time", async () => {
    const model = scripted(
      { role: "model", parts: [{ functionCall: { name: "get_road_status", args: {} } }, { functionCall: { name: "get_service_status", args: {} } }] },
      say("River bridge road is blocked. The health centre can be reached by the Kasarde road."),
    );
    const results: Record<string, ToolResult> = {
      get_road_status: { items: [{ road: "River bridge road", status: "blocked" }], checkedAt: 5_000 },
      get_service_status: { items: [{ name: "PHC", access: "reachable" }], checkedAt: 2_000 },
    };
    const reply = await answerQuestion("Can I reach the clinic?", model, async (name) => results[name]);
    expect(reply).toEqual({
      kind: "answer",
      text: "River bridge road is blocked. The health centre can be reached by the Kasarde road.",
      checkedAt: 2_000,
      tools: ["get_road_status", "get_service_status"],
    });
  });

  it("ignores empty tools when picking the checked time", async () => {
    const model = scripted(
      { role: "model", parts: [{ functionCall: { name: "a", args: {} } }, { functionCall: { name: "b", args: {} } }] },
      say("ok"),
    );
    const reply = await answerQuestion("q", model, async (n) => (n === "a" ? { items: [{}], checkedAt: 9 } : EMPTY));
    expect(reply).toMatchObject({ kind: "answer", checkedAt: 9, tools: ["a"] });
  });

  it("sends tool results back to the model, marking empty ones", async () => {
    const model = scripted(call("get_road_status"), say("done"));
    await answerQuestion("q", model, async () => EMPTY);
    const sent = (model as ReturnType<typeof vi.fn>).mock.calls[1][0] as Content[];
    const response = sent.flatMap((c) => c.parts).find((p) => p.functionResponse)?.functionResponse;
    expect(response).toEqual({
      name: "get_road_status",
      response: { items: [], note: "No checked data." },
    });
  });

  it("gives up with noData if the model never stops calling tools", async () => {
    const model: CallModel = async () => call("get_road_status");
    const reply = await answerQuestion("q", model, async () => ({ items: [{}], checkedAt: 1 }));
    expect(reply).toEqual({ kind: "noData" });
  });

  it("passes model errors up so the server can answer 'unavailable'", async () => {
    const model: CallModel = async () => {
      throw new Error("Gemini HTTP 503");
    };
    await expect(answerQuestion("q", model, async () => EMPTY)).rejects.toThrow();
  });
});
