/**
 * Gemini over REST (generateContent with function calling). The API key is a
 * Cloud Functions secret and only ever sent from the server.
 */
import type { Fetch } from "./external";

export interface Part {
  text?: string;
  functionCall?: { name: string; args?: Record<string, unknown> };
  functionResponse?: { name: string; response: Record<string, unknown> };
  [key: string]: unknown;
}
export interface Content {
  role: "user" | "model";
  parts: Part[];
}

export type CallModel = (contents: Content[], opts: { mustUseTool: boolean }) => Promise<Content>;

export const DEFAULT_MODEL = "gemini-3.5-flash-lite";

export const FUNCTION_DECLARATIONS = [
  {
    name: "get_road_status",
    description: "Checked status of roads: open, blocked, unverified or conflicting, with when each was last checked. Give a road name, or a village to list its roads.",
    parameters: {
      type: "object",
      properties: {
        road: { type: "string", description: "Road name, short code or a place it connects, e.g. 'Shel' or 'river bridge'" },
        village: { type: "string", description: "Village name. Leave out for the person's own village." },
      },
    },
  },
  {
    name: "get_service_status",
    description: "Whether clinics, schools, pharmacies and transport in a village can be reached by road right now.",
    parameters: {
      type: "object",
      properties: {
        service: { type: "string", enum: ["clinic", "hospital", "pharmacy", "school", "transport"] },
        village: { type: "string", description: "Village name. Leave out for the person's own village." },
      },
    },
  },
  {
    name: "find_alternate_route",
    description: "Up to 3 other roads to a place, safest first, with distance, driving time and safety (safe, caution, unsafe).",
    parameters: {
      type: "object",
      properties: {
        to: { type: "string", description: "Where the person wants to go" },
        from_village: { type: "string", description: "Starting village. Leave out for the person's own village." },
      },
      required: ["to"],
    },
  },
  {
    name: "find_nearby_places",
    description: "Nearest places of a kind (from OpenStreetMap and the village's own list), with distance in km and whether the road there is open.",
    parameters: {
      type: "object",
      properties: {
        category: { type: "string", enum: ["clinic", "hospital", "pharmacy", "school", "transport"] },
        village: { type: "string", description: "Village name. Leave out for the person's own village." },
      },
      required: ["category"],
    },
  },
];

const LANGUAGE = { en: "English", hi: "Hindi", mr: "Marathi", kok: "Konkani (Devanagari script)" } as const;

export function systemPrompt(locale: keyof typeof LANGUAGE, villageName: string) {
  return [
    "You are SaarthiLink, a helper for people in isolated villages in India.",
    `The person lives in ${villageName}. Reply in ${LANGUAGE[locale]}.`,
    "Use only facts returned by the tools. Never add facts from your own knowledge, never guess, and never say a road is safe unless the tool says so.",
    "If the tools return nothing useful, say only that you do not have checked information.",
    "Write 1 to 4 short, plain sentences. Use names, distances and phone numbers from the tools. Do not mention times; the app shows when the information was checked.",
    "Do not give medical advice, diagnoses or medicine doses. For anything urgent, tell them to call 108 (ambulance) or 112 (emergency).",
    "You may describe routes, but the person decides whether to travel.",
  ].join("\n");
}

export function geminiModel(opts: { apiKey: string; model: string; system: string; fetch: Fetch }): CallModel {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(opts.model)}:generateContent`;
  return async (contents, { mustUseTool }) => {
    const response = await opts.fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": opts.apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: opts.system }] },
        contents,
        tools: [{ functionDeclarations: FUNCTION_DECLARATIONS }],
        toolConfig: { functionCallingConfig: { mode: mustUseTool ? "ANY" : "AUTO" } },
        generationConfig: { temperature: 0.2, maxOutputTokens: 600 },
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) throw new Error(`Gemini HTTP ${response.status}`);
    const json = (await response.json()) as { candidates?: { content?: Content }[] };
    const content = json.candidates?.[0]?.content;
    if (!content?.parts) throw new Error("Gemini returned no content");
    return { role: "model", parts: content.parts };
  };
}
