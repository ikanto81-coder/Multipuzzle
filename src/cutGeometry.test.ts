import { describe, expect, it } from "vitest";
import { generateCutPattern, generateVoronoiCutPattern, validateCutPattern, type CutStyle } from "./cutGeometry";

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

describe("Voronoi canonical edge graph", () => {
  it("stores each shared cell boundary once and validates reciprocal use", () => {
    const pattern = generateVoronoiCutPattern(64, 29, 1000, 700);
    const result = validateCutPattern(pattern);
    expect(result.valid).toBe(true);
    expect(pattern.pieces.length).toBeGreaterThan(40);
    expect(pattern.edges.every(edge => edge.ownerPieceIds.length === 1 || edge.ownerPieceIds.length === 2)).toBe(true);
    expect(pattern.edges.filter(edge => edge.ownerPieceIds.length === 2).length).toBeGreaterThan(0);
  });

  it("uses one shared cubic curve for every internal organic seam", () => {
    const pattern = generateVoronoiCutPattern(48, 31, 900, 600);
    const internal = pattern.edges.filter(edge => edge.ownerPieceIds.length === 2);
    expect(internal.length).toBeGreaterThan(0);
    expect(internal.every(edge => edge.kind === "organic" && edge.control1 && edge.control2)).toBe(true);
    expect(pattern.edges.filter(edge => edge.ownerPieceIds.length === 1).every(edge => edge.kind === "outer" && !edge.control1 && !edge.control2)).toBe(true);
    expect(pattern.pieces.every(piece => piece.path.includes("C "))).toBe(true);
    expect(validateCutPattern(pattern).valid).toBe(true);
  });

  it("rejects edge owner metadata that disagrees with actual piece references", () => {
    const pattern = generateVoronoiCutPattern(32, 14, 800, 500);
    const shared = pattern.edges.find(edge => edge.ownerPieceIds.length === 2);
    expect(shared).toBeDefined();
    shared!.ownerPieceIds.pop();
    const result = validateCutPattern(pattern);
    expect(result.valid).toBe(false);
    expect(result.issues.some(issue => issue.includes("owner list does not match"))).toBe(true);
  });

  it("keeps organic curve control points inside the board", () => {
    const width = 720, height = 480;
    const pattern = generateVoronoiCutPattern(120, 2026, width, height);
    const controls = pattern.edges.flatMap(edge => [edge.control1, edge.control2].filter((p): p is { x: number; y: number } => Boolean(p)));
    expect(controls.length).toBeGreaterThan(0);
    for (const p of controls) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(width);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(height);
    }
  });

  it("rejects non-finite canonical edge coordinates", () => {
    const pattern = generateVoronoiCutPattern(24, 18, 600, 400);
    pattern.edges[0].a.x = Number.NaN;
    const result = validateCutPattern(pattern);
    expect(result.valid).toBe(false);
    expect(result.issues.some(issue => issue.includes("non-finite coordinate"))).toBe(true);
  });

  it("is deterministic for the same seed", () => {
    const a = generateVoronoiCutPattern(40, 77);
    const b = generateVoronoiCutPattern(40, 77);
    expect(a.pieces.map(piece => piece.path)).toEqual(b.pieces.map(piece => piece.path));
  });
});
