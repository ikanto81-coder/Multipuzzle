import { describe, expect, it } from "vitest";
import { generateNorthAmericanWildlifePartition, generateReindeerWildlifePartition } from "./northAmericanWildlife";
import { REINDEER_SILHOUETTE_GEOMETRY } from "./reindeerTemplate";
import { multiPolygonArea } from "./figuralGeometry";
import type { MultiPolygon } from "./figuralGeometry";

const board: MultiPolygon = [[[[0,0],[1000,0],[1000,700],[0,700],[0,0]]]];

describe("North American wildlife figural partition", () => {
  it("creates separate animal-shaped pieces and fills the remaining silhouette", () => {
    const result = generateNorthAmericanWildlifePartition(board, 80, 17);
    expect(result.pieces.filter(piece => piece.kind === "animal-motif")).toHaveLength(6);
    expect(result.pieces.filter(piece => piece.kind === "filler").length).toBeGreaterThan(0);
    expect(result.pieces.every(piece => piece.geometry.length === 1)).toBe(true);
    expect(result.validation.valid, result.validation.issues.join("; ")).toBe(true);
    expect(result.sharedEdges.issues).toEqual([]);
    expect(result.sharedEdges.issues).toEqual([]);
    expect(result.sharedEdges.internalEdgeCount).toBeGreaterThan(0);
    expect(result.sharedEdges.boundaryEdgeCount).toBeGreaterThan(0);
    expect(result.validation.gapArea).toBeCloseTo(0, 4);
    expect(result.validation.overlapArea).toBeCloseTo(0, 4);
    expect(result.validation.outsideArea).toBeCloseTo(0, 4);
  });

  it("produces deterministic motif and filler geometry for the same seed", () => {
    const first = generateNorthAmericanWildlifePartition(board, 64, 2026);
    const second = generateNorthAmericanWildlifePartition(board, 64, 2026);
    expect(first.pieces.map(piece => piece.geometry)).toEqual(second.pieces.map(piece => piece.geometry));
  });

  it("keeps the motif artwork-independent and clipped to the selected silhouette", () => {
    const smaller: MultiPolygon = [[[[0,0],[700,0],[700,500],[0,500],[0,0]]]];
    const result = generateNorthAmericanWildlifePartition(smaller, 80, 17, 700, 500);
    expect(result.validation.outsideArea).toBeLessThan(1);
    expect(result.pieces.every(piece => piece.kind === "animal-motif" || piece.kind === "filler")).toBe(true);
  });
});

describe("reindeer fixed wildlife template", () => {
  it("has a measurable closed silhouette and produces a clipped animal-piece partition", () => {
    expect(multiPolygonArea(REINDEER_SILHOUETTE_GEOMETRY)).toBeGreaterThan(1000);
    const result = generateReindeerWildlifePartition(72, 31);
    expect(result.pieces.filter(piece => piece.kind === "animal-motif").length).toBeGreaterThan(0);
    expect(result.validation.valid, result.validation.issues.join("; ")).toBe(true);
  });
});
