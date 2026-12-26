import { generatePuzzle } from "./geometry";
import { generateIndependentCutCells, type IndependentStyle } from "./independentCutEngines";
import { resolveInnerStyle, type UniformInnerStyle } from "./puzzleDesign";
import type { MultiPolygon } from "./figuralGeometry";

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
  const polygons = resolved.cutStyle === "voronoi"
    ? generatePuzzle("voronoi", count, seed, width, height).pieces.map(piece => piece.points)
    : generateIndependentCutCells(
        resolved.cutStyle as IndependentStyle,
        count,
        seed,
        width,
        height,
        resolved.organicVariant ?? "amoeba"
      );
  return polygons.filter(points => points.length >= 3).map(points => {
    const ring: [number, number][] = points.map(point => [point.x, point.y]);
    ring.push(ring[0]);
    return [[ring]];
  });
}
