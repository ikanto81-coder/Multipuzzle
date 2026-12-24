import { describe, expect, it } from "vitest";
import { generateStyleCutPattern, validateStyleCutPattern } from "./styleAdapters";
import type { CutStyle } from "./cutGeometry";

describe("cut style adapters", () => {
  it.each(["grid", "angular", "classic", "handcrafted", "voronoi", "organic", "maze", "dendrite"] as CutStyle[])("routes %s to its matching geometry and validator", style => {
    const pattern = generateStyleCutPattern(style, 48, 19, 1000, 700);
    expect(pattern.style).toBe(style);
    expect(pattern.pieces.length).toBeGreaterThan(0);
    expect(validateStyleCutPattern(pattern).valid).toBe(true);
    if (style === "maze") expect(pattern.mazeTopology).toBeDefined();
  });
});
