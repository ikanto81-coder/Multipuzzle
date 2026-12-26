import { clipToSilhouette, multiPolygonArea, type MultiPolygon, validateFiguralPartition } from "./figuralGeometry";

export type GeometryStyle = "handcrafted" | "voronoi" | "maze" | "figural";
export type TemplateTransform = {
  x: number;
  y: number;
  scale: number;
  rotation: number;
};
export type ComposableTemplate = {
  id: string;
  version: number;
  name: string;
  style: GeometryStyle;
  width: number;
  height: number;
  /** Closed polygon pieces in template-local coordinates. */
  pieces: MultiPolygon[];
};
export type TemplatePlacement = {
  templateId: string;
  transform: TemplateTransform;
};
export type ComposedPiece = {
  sourceTemplateId: string;
  sourcePieceIndex: number;
  geometry: MultiPolygon;
};
export type CompositionResult = {
  width: number;
  height: number;
  pieces: ComposedPiece[];
};

/** Apply scale, rotation (degrees), then translation to every point. */
export function transformTemplateGeometry(
  geometry: MultiPolygon,
  transform: TemplateTransform
): MultiPolygon {
  const radians = transform.rotation * Math.PI / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  return geometry.map(polygon => polygon.map(ring => ring.map(([x, y]) => {
    const sx = x * transform.scale;
    const sy = y * transform.scale;
    return [
      transform.x + sx * cos - sy * sin,
      transform.y + sx * sin + sy * cos
    ] as [number, number];
  })));
}

/** Place prepared templates on one shared board without altering their source assets. */
export function composeTemplates(
  templates: ComposableTemplate[],
  placements: TemplatePlacement[],
  width: number,
  height: number
): CompositionResult {
  const byId = new Map(templates.map(template => [template.id, template]));
  const pieces: ComposedPiece[] = [];
  for (const placement of placements) {
    const template = byId.get(placement.templateId);
    if (!template) throw new Error(`Unknown template: ${placement.templateId}`);
    for (let index = 0; index < template.pieces.length; index++) {
      pieces.push({
        sourceTemplateId: template.id,
        sourcePieceIndex: index,
        geometry: transformTemplateGeometry(template.pieces[index], placement.transform)
      });
    }
  }
  return { width, height, pieces };
}

/**
 * Validates a composition as a partition of the board.
 * Templates are composable only when their transformed pieces collectively
 * cover the board without gaps, overlaps or out-of-board geometry.
 */
export function validateComposition(composition: CompositionResult, tolerance = 0.001) {
  const board: MultiPolygon = [[[
    [0, 0], [composition.width, 0], [composition.width, composition.height],
    [0, composition.height], [0, 0]
  ]]];
  const geometries = composition.pieces.map(piece => piece.geometry);
  return validateFiguralPartition(board, geometries, tolerance);
}

/** Utility for composition UIs to display the total area occupied by placed pieces. */
export function compositionArea(composition: CompositionResult): number {
  return composition.pieces.reduce((sum, piece) => sum + multiPolygonArea(piece.geometry), 0);
}

/** Clip every composed piece to a reviewed outer silhouette; source templates remain unchanged. */
export function clipCompositionToSilhouette(
  composition: CompositionResult,
  silhouette: MultiPolygon
): CompositionResult {
  return {
    ...composition,
    pieces: composition.pieces.flatMap(piece => {
      const clipped = clipToSilhouette(piece.geometry, silhouette);
      return clipped.length ? [{ ...piece, geometry: clipped }] : [];
    })
  };
}

/** Validate the clipped result against the actual silhouette rather than the rectangular board. */
export function validateSilhouetteComposition(
  composition: CompositionResult,
  silhouette: MultiPolygon,
  tolerance = 0.001
) {
  return validateFiguralPartition(silhouette, composition.pieces.map(piece => piece.geometry), tolerance);
}
