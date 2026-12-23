import { describe, expect, it } from "vitest";
import { generateCutPattern, validateCutPattern, type CutStyle } from "./cutGeometry";

describe("shared-edge cut geometry", () => {
  it.each(["grid", "angular", "classic", "organic", "handcrafted"] as CutStyle[])("%s creates a complete reciprocal edge graph", style => {
    const pattern = generateCutPattern(style, 5, 7, 700, 500, 91);
    const result = validateCutPattern(pattern);
    expect(result.valid).toBe(true);
    expect(pattern.pieces).toHaveLength(35);
    expect(pattern.edges.filter(edge => edge.ownerPieceIds.length === 2)).toHaveLength(5 * 6 + 4 * 7);
  });

  it("is deterministic for the same inputs", () => {
    const a = generateCutPattern("classic", 4, 6, 600, 400, 123);
    const b = generateCutPattern("classic", 4, 6, 600, 400, 123);
    expect(a.pieces.map(piece => piece.path)).toEqual(b.pieces.map(piece => piece.path));
  });

  it("keeps every boundary within the board's rectangular bounds at its endpoints", () => {
    const pattern = generateCutPattern("angular", 3, 4, 400, 300);
    for (const edge of pattern.edges) for (const p of [edge.a, edge.b]) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(400);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(300);
    }
  });
});
