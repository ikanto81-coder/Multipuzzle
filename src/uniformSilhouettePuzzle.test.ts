import { describe, expect, it } from "vitest";
import { generateUniformSilhouettePuzzle } from "./uniformSilhouettePuzzle";
import { svgPathToMultiPolygon } from "./figuralGeometry";

const catLikeOuter = svgPathToMultiPolygon(
  "M 0 24 L 18 0 L 35 18 L 65 18 L 82 0 L 100 24 L 94 70 L 75 78 L 65 100 L 52 82 L 48 82 L 35 100 L 25 78 L 6 70 Z"
);

describe("uniform style on an independent outer silhouette", () => {
  it.each(["organic-amoeba", "organic-coral", "maze", "dendrite", "voronoi", "handcrafted"] as const)(
    "fills a cat-like outer contour using only %s pieces",
    style => {
      const result = generateUniformSilhouettePuzzle({
        outer: catLikeOuter,
        style,
        pieceCount: 48,
        seed: 27,
        width: 100,
        height: 100
      });
      expect(result.pieces.length).toBeGreaterThan(0);
      expect(result.pieces.every(piece => piece.style === style)).toBe(true);
      expect(result.validation.valid, result.validation.issues.join("; ")).toBe(true);
      expect(result.sharedEdges.issues).toEqual([]);
      expect(result.valid).toBe(true);
    }
  );
});
