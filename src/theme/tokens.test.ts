import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { tokens } from "./tokens";

const css = readFileSync(path.resolve(__dirname, "../app/globals.css"), "utf8");

describe("theme tokens", () => {
  it("globals.css defines every token from tokens.ts", () => {
    for (const hex of Object.values(tokens)) {
      expect(css.toUpperCase()).toContain(hex.toUpperCase());
    }
  });

  it("globals.css uses no hex colour outside the token set", () => {
    const allowed = new Set(Object.values(tokens).map((h) => h.toUpperCase()));
    const used = css.match(/#[0-9a-fA-F]{6}\b/g) ?? [];
    for (const hex of used) expect(allowed.has(hex.toUpperCase())).toBe(true);
  });
});
