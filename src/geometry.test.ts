import { describe, expect, it } from "vitest";
import { generatePuzzle, validateGeometry } from "./geometry";

describe("generatePuzzle", () => {
  it("creates a deterministic partition for the same seed", () => {
    const first = generatePuzzle("organic", 36, 123);
    const second = generatePuzzle("organic", 36, 123);
    expect(first.pieces.map(piece => piece.path)).toEqual(second.pieces.map(piece => piece.path));
  });

  it("covers the complete board with valid closed polygons", () => {
    const geometry = generatePuzzle("voronoi", 64, 77);
    const result = validateGeometry(geometry);
    expect(result.valid).toBe(true);
    expect(result.coverage).toBeCloseTo(1, 3);
    expect(geometry.pieces.every(piece => piece.path.endsWith(" Z"))).toBe(true);
  });

  it("keeps the requested style metadata and bounded piece count", () => {
    const geometry = generatePuzzle("maze", 1000, 8);
    expect(geometry.style).toBe("maze");
    expect(geometry.pieces.length).toBeLessThanOrEqual(400);
  });
});