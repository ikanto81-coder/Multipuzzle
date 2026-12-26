import { generateStyleCutPattern } from "./styleAdapters";
import { resolveInnerStyle, type UniformInnerStyle } from "./puzzleDesign";
import {
  clipToSilhouette,
  multiPolygonArea,
  svgPathToMultiPolygon,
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

  const resolved = resolveInnerStyle(input.style);
  const pattern = generateStyleCutPattern(resolved.cutStyle, count, seed, width, height, resolved.organicVariant ?? "amoeba");
  const pieces: CompositePiece[] = [];
  for (const source of pattern.pieces) {
    const sourceGeometry = svgPathToMultiPolygon(source.path);
    const clipped = clipToSilhouette(sourceGeometry, input.outer);
    clipped.forEach((polygon, index) => {
      const geometry: MultiPolygon = [polygon];
      if (multiPolygonArea(geometry) <= 1e-7) return;
      pieces.push({
        id: `uniform-${source.id}-${index + 1}`,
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
