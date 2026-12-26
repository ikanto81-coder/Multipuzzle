import { generateStyleCellGeometry } from "./styleGeometry";
import type { UniformInnerStyle } from "./puzzleDesign";
import {
  clipToSilhouette,
  multiPolygonArea,
  validateFiguralPartition,
  type MultiPolygon,
  type PartitionValidation
} from "./figuralGeometry";
import type { CompositePiece, SharedEdgeAudit } from "./compositePuzzle";
import { auditCompositeSharedEdges } from "./compositePuzzle";

export type UniformSilhouettePuzzleInput = {
  outer: MultiPolygon;
  style: UniformInnerStyle;
  pieceCount?: number;
  seed?: number;
  width?: number;
  height?: number;
  tolerance?: number;
};

export type UniformSilhouettePuzzleResult = {
  outer: MultiPolygon;
  style: UniformInnerStyle;
  pieces: CompositePiece[];
  validation: PartitionValidation;
  sharedEdges: SharedEdgeAudit;
  valid: boolean;
};

/**
 * Applies one selected cut style to an independent outer silhouette.
 * Every clipped result is retained as real cut geometry; disconnected
 * intersections are split into separate physical pieces.
 */
export function generateUniformSilhouettePuzzle(input: UniformSilhouettePuzzleInput): UniformSilhouettePuzzleResult {
  const width = input.width ?? 1000;
  const height = input.height ?? 700;
  const count = input.pieceCount ?? 80;
  const seed = input.seed ?? 17;
  const tolerance = input.tolerance ?? 0.001;
  if (multiPolygonArea(input.outer) <= 1e-7) throw new Error("A valid outer silhouette is required.");

  const sourceCells = generateStyleCellGeometry(input.style, count, seed, width, height);
  const pieces: CompositePiece[] = [];
  for (let sourceIndex = 0; sourceIndex < sourceCells.length; sourceIndex++) {
    const clipped = clipToSilhouette(sourceCells[sourceIndex], input.outer);
    clipped.forEach((polygon, index) => {
      const geometry: MultiPolygon = [polygon];
      if (multiPolygonArea(geometry) <= 1e-7) return;
      pieces.push({
        id: `uniform-${sourceIndex + 1}-${index + 1}`,
        label: `Parça ${pieces.length + 1}`,
        role: "filler",
        style: input.style,
        geometry
      });
    });
  }
  const validation = validateFiguralPartition(input.outer, pieces.map(piece => piece.geometry), tolerance);
  const sharedEdges = auditCompositeSharedEdges(input.outer, pieces);
  return {
    outer: input.outer,
    style: input.style,
    pieces,
    validation,
    sharedEdges,
    valid: validation.valid && sharedEdges.issues.length === 0
  };
}
