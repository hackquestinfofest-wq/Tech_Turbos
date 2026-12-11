import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import hi from "../../messages/hi.json";
import mr from "../../messages/mr.json";
import kok from "../../messages/kok.json";

type Tree = { [k: string]: string | Tree };

function flatten(tree: Tree, prefix = ""): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(tree)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === "string") out[key] = v;
    else Object.assign(out, flatten(v, key));
  }
  return out;
}

// A placeholder is {name} or {name, plural ...}; plural branch text like {No contacts} is not.
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\s*[,}]/g)].map((m) => m[1]).sort();
const base = flatten(en as Tree);

describe.each([
  ["hi", hi],
  ["mr", mr],
  ["kok", kok],
])("%s messages", (_name, messages) => {
  const flat = flatten(messages as Tree);

  it("has exactly the same keys as English", () => {
    expect(Object.keys(flat).sort()).toEqual(Object.keys(base).sort());
  });

  it("has no empty strings", () => {
    for (const [k, v] of Object.entries(flat)) expect(v.trim(), k).not.toBe("");
  });

  it("keeps every placeholder", () => {
    for (const k of Object.keys(base)) {
      expect(new Set(placeholders(flat[k] ?? "")), k).toEqual(new Set(placeholders(base[k])));
    }
  });
});
