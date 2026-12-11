import { describe, expect, it } from "vitest";
import { bboxOf, latToTileY, lngToTileX, tileUrls } from "./tiles";

describe("tile math", () => {
  it("computes standard slippy-map tile numbers", () => {
    expect(lngToTileX(0, 1)).toBe(1);
    expect(latToTileY(0, 1)).toBe(1);
    expect(lngToTileX(73.7, 14)).toBe(11546);
  });

  it("keeps a village download small", () => {
    const urls = tileUrls(bboxOf([[15.99, 73.7], [16.01, 73.735]]));
    expect(urls.length).toBeGreaterThan(10);
    expect(urls.length).toBeLessThan(400);
    expect(urls[0]).toMatch(/^https:\/\/tile\.openstreetmap\.org\/12\/\d+\/\d+\.png$/);
  });
});
