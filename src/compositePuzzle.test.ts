import { describe, expect, it } from "vitest";
import { composeAnimalFigurePuzzle, generateCompositePuzzleFromStyle, validateCompositePartition } from "./compositePuzzle";
import type { MultiPolygon } from "./figuralGeometry";
import { generateNorthAmericanWildlifePartition } from "./northAmericanWildlife";
import { REINDEER_SILHOUETTE_GEOMETRY } from "./reindeerTemplate";

const square: MultiPolygon = [[[[0, 0], [100, 0], [100, 100], [0, 100], [0, 0]]]];
const animalA: MultiPolygon = [[[[10, 10], [30, 10], [30, 30], [10, 30], [10, 10]]]];
const animalB: MultiPolygon = [[[[65, 65], [85, 65], [85, 85], [65, 85], [65, 65]]]];
const cells: MultiPolygon[] = [];
for (let row = 0; row < 5; row++) {
  for (let col = 0; col < 5; col++) {
    const x = col * 20, y = row * 20;
    cells.push([[[[x, y], [x + 20, y], [x + 20, y + 20], [x, y + 20], [x, y]]]]);
  }
}

describe("composite animal figure puzzle", () => {
  it("keeps animal silhouettes as real pieces and fills all remaining area", () => {
    const result = composeAnimalFigurePuzzle({
      outer: square,
      animalMotifs: [
        { id: "cat-1", label: "Kedi", geometry: animalA },
        { id: "bird-1", label: "Kuş", geometry: animalB }
      ],
      fillerCandidates: cells,
      fillerStyle: "organic-amoeba"
    });

    expect(result.pieces.filter(piece => piece.role === "animal-motif")).toHaveLength(2);
    expect(result.pieces.find(piece => piece.id === "cat-1")?.style).toBe("figural");
    expect(result.validation.valid).toBe(true);
    expect(result.sharedEdges.internalEdgeCount).toBeGreaterThan(0);
    expect(result.sharedEdges.issues).toEqual([]);
    expect(result.valid).toBe(true);
    expect(result.validation.gapArea).toBeCloseTo(0, 5);
    expect(result.validation.overlapArea).toBeCloseTo(0, 5);
  });

  it.each(["organic-amoeba", "organic-coral"] as const)(
    "generates complete composite filler with %s",
    fillerStyle => {
      const result = generateCompositePuzzleFromStyle({
        outer: square,
        animalMotifs: [{ id: "cat-1", label: "Kedi", geometry: animalA }],
        fillerStyle,
        pieceCount: 36,
        seed: 41,
        width: 100,
        height: 100
      });
      expect(result.pieces.some(piece => piece.id === "cat-1" && piece.role === "animal-motif")).toBe(true);
      expect(result.validation.valid).toBe(true);
      expect(result.sharedEdges.issues).toEqual([]);
      expect(result.valid).toBe(true);
    }
  );

  it.each(["organic-amoeba", "organic-coral", "voronoi", "maze", "dendrite", "handcrafted"] as const)(
    "fills the reindeer silhouette around six wildlife motifs using %s geometry",
    fillerStyle => {
      const prepared = generateNorthAmericanWildlifePartition(REINDEER_SILHOUETTE_GEOMETRY, 72, 17);
      const animalMotifs = prepared.pieces
        .filter(piece => piece.kind === "animal-motif")
        .map(piece => ({ id: piece.id, label: piece.label ?? piece.id, geometry: piece.geometry }));
      const result = generateCompositePuzzleFromStyle({
        outer: REINDEER_SILHOUETTE_GEOMETRY,
        animalMotifs,
        fillerStyle,
        pieceCount: 72,
        seed: 17,
        width: 1000,
        height: 700
      });
      expect(result.pieces.filter(piece => piece.role === "animal-motif")).toHaveLength(6);
      expect(result.valid, result.validation.issues.join("; ")).toBe(true);
    }
  );

  it("rejects overlapping animal figures instead of merging them into one overlay", () => {
    const overlapping: MultiPolygon = [[[[20, 20], [40, 20], [40, 40], [20, 40], [20, 20]]]];
    expect(() => composeAnimalFigurePuzzle({
      outer: square,
      animalMotifs: [
        { id: "cat-1", label: "Kedi", geometry: animalA },
        { id: "dog-1", label: "Köpek", geometry: overlapping }
      ],
      fillerCandidates: cells,
      fillerStyle: "organic-coral"
    })).toThrow(/overlap/);
  });


  it("detects overlap and uncovered area even when summed piece area equals the board", () => {
    const half: MultiPolygon = [[[[0, 0], [50, 0], [50, 100], [0, 100], [0, 0]]]];
    const duplicatePieces = [0, 1].map(index => ({
      id: `duplicate-${index}`, label: "Duplicate half", role: "filler" as const,
      style: "voronoi" as const, geometry: half
    }));
    const result = validateCompositePartition(square, duplicatePieces);
    expect(result.valid).toBe(false);
    expect(result.gapArea).toBeCloseTo(5000);
    expect(result.overlapArea).toBeCloseTo(5000);
    expect(result.issues.some(issue => issue.toLowerCase().includes("overlap"))).toBe(true);
    expect(result.issues.some(issue => issue.toLowerCase().includes("gap"))).toBe(true);
  });


  it("detects partial overlaps and the uncovered remainder without exact duplicate contours", () => {
    const left: MultiPolygon = [[[[0, 0], [60, 0], [60, 100], [0, 100], [0, 0]]]];
    const right: MultiPolygon = [[[[40, 0], [90, 0], [90, 100], [40, 100], [40, 0]]]];
    const pieces = [left, right].map((geometry, index) => ({
      id: `partial-${index}`, label: "Partial overlap", role: "filler" as const,
      style: "voronoi" as const, geometry
    }));
    const result = validateCompositePartition(square, pieces);
    expect(result.valid).toBe(false);
    expect(result.overlapArea).toBeCloseTo(2000, 5);
    expect(result.gapArea).toBeCloseTo(1000, 5);
    expect(result.issues.some(issue => issue.toLowerCase().includes("overlap"))).toBe(true);
    expect(result.issues.some(issue => issue.toLowerCase().includes("gap"))).toBe(true);
  });

  it("fails closed when pairwise intersection geometry cannot be measured", () => {
    const malformed: MultiPolygon = [[[[Number.NaN, 10], [40, 10], [40, 40], [Number.NaN, 10]]]];
    const result = validateCompositePartition(square, [
      { id: "valid-half", label: "Half", role: "filler", style: "voronoi", geometry: animalA },
      { id: "malformed", label: "Malformed", role: "filler", style: "voronoi", geometry: malformed }
    ]);
    expect(result.valid).toBe(false);
    expect(result.issues.some(issue => issue.includes("Could not reliably measure intersection"))).toBe(true);
  });

  it("rejects a piece edge that crosses an interior silhouette hole", () => {
    const holedOuter: MultiPolygon = [[[
      [0, 0], [100, 0], [100, 100], [0, 100], [0, 0]
    ], [
      [40, 40], [40, 60], [60, 60], [60, 40], [40, 40]
    ]]];
    const crossingPiece: MultiPolygon = [[[
      [20, 45], [80, 45], [80, 55], [20, 55], [20, 45]
    ]]];
    const result = validateCompositePartition(holedOuter, [{
      id: "crosses-hole", label: "Hole crossing", role: "filler",
      style: "organic-amoeba", geometry: crossingPiece
    }]);
    expect(result.valid).toBe(false);
    expect(result.issues.some(issue => issue.includes("crosses a hole/boundary"))).toBe(true);
  });

  it("rejects a piece edge crossing a concave indentation even when its vertices are inside", () => {
    const concaveOuter: MultiPolygon = [[[
      [0, 0], [100, 0], [100, 100], [70, 100],
      [70, 30], [30, 30], [30, 100], [0, 100], [0, 0]
    ]]];
    const bridgePiece: MultiPolygon = [[[
      [20, 45], [80, 45], [80, 55], [20, 55], [20, 45]
    ]]];
    const result = validateCompositePartition(concaveOuter, [{
      id: "crosses-notch", label: "Concavity crossing", role: "filler",
      style: "organic-coral", geometry: bridgePiece
    }]);
    expect(result.valid).toBe(false);
    expect(result.issues.some(issue => issue.includes("crosses a hole/boundary"))).toBe(true);
  });

  it("rejects an animal motif that crosses the outer silhouette", () => {
    const outside: MultiPolygon = [[[[-5, 10], [15, 10], [15, 30], [-5, 30], [-5, 10]]]];
    expect(() => composeAnimalFigurePuzzle({
      outer: square,
      animalMotifs: [{ id: "cat-1", label: "Kedi", geometry: outside }],
      fillerCandidates: cells,
      fillerStyle: "voronoi"
    })).toThrow(/fully inside/);
  });
});
