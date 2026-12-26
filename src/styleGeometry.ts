import { generatePuzzle } from "./geometry";
import { generateIndependentCutPattern, type IndependentStyle } from "./independentCutEngines";
import { resolveInnerStyle, type UniformInnerStyle } from "./puzzleDesign";
import { svgPathToMultiPolygon, type MultiPolygon } from "./figuralGeometry";

/**
 * Returns the uncurved canonical cell domains for clipping/boolean operations.
 * Shared-edge curves are a renderer concern and are applied only after a
 * clipped topology has been established.
 */
export function generateStyleCellGeometry(
  style: UniformInnerStyle,
  count = 80,
  seed = 17,
  width = 1000,
  height = 700
): MultiPolygon[] {
  const resolved = resolveInnerStyle(style);
  if (resolved.cutStyle === "voronoi") {
    return generatePuzzle("voronoi", count, seed, width, height).pieces.map(piece => {
      const ring: [number, number][] = piece.points.map(point => [point.x, point.y]);
      ring.push(ring[0]);
      return [[ring]];
    });
  }
  const pattern = generateIndependentCutPattern(
    resolved.cutStyle as IndependentStyle,
    count,
    seed,
    width,
    height,
    resolved.organicVariant ?? "amoeba",
    false
  );
  return pattern.pieces.map(piece => svgPathToMultiPolygon(piece.path));
}
