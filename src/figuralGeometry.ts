import * as polygonClipping from "polygon-clipping";

export type Coordinate = [number, number];
export type Ring = Coordinate[];
export type Polygon = Ring[];
export type MultiPolygon = Polygon[];

const clipping = polygonClipping as unknown as {
  union: (...geometries: unknown[]) => MultiPolygon;
  intersection: (...geometries: unknown[]) => MultiPolygon;
  difference: (...geometries: unknown[]) => MultiPolygon;
};

function asGeometry(value: MultiPolygon): unknown {
  return value;
}

/** Absolute area of a ring using the shoelace formula. */
function ringArea(ring: Ring): number {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[i + 1];
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum) / 2;
}

/** Area of Polygon/MultiPolygon coordinates, accounting for interior holes. */
export function multiPolygonArea(geometry: MultiPolygon): number {
  return geometry.reduce((total, polygon) => {
    const [outer, ...holes] = polygon;
    if (!outer) return total;
    return total + ringArea(outer) - holes.reduce((sum, hole) => sum + ringArea(hole), 0);
  }, 0);
}

/** Merge overlapping motif shapes into one clipped motif region. */
export function unionMotifs(outer: MultiPolygon, motifs: MultiPolygon[]): MultiPolygon {
  if (motifs.length === 0) return [];
  const merged = clipping.union(...motifs.map(asGeometry));
  return clipping.intersection(asGeometry(outer), asGeometry(merged));
}

/** The part of the outer silhouette not occupied by motif pieces. */
export function subtractMotifs(outer: MultiPolygon, clippedMotifs: MultiPolygon): MultiPolygon {
  if (clippedMotifs.length === 0) return outer;
  return clipping.difference(asGeometry(outer), asGeometry(clippedMotifs));
}

/** Clip each candidate Voronoi cell to the remaining free region. */
export function fillRemainderWithCells(remainder: MultiPolygon, cells: MultiPolygon[]): MultiPolygon[] {
  if (remainder.length === 0) return [];
  return cells
    .map(cell => clipping.intersection(asGeometry(remainder), asGeometry(cell)))
    .filter(piece => multiPolygonArea(piece) > 1e-7);
}

export type PartitionValidation = {
  valid: boolean;
  outerArea: number;
  piecesArea: number;
  unionArea: number;
  gapArea: number;
  overlapArea: number;
  outsideArea: number;
  issues: string[];
};

/**
 * Checks area coverage, overlap and spill outside the silhouette.
 * This is a geometric partition check, not a manufacturing certification.
 */
export function validateFiguralPartition(outer: MultiPolygon, pieces: MultiPolygon[], tolerance = 0.001): PartitionValidation {
  const issues: string[] = [];
  const outerArea = multiPolygonArea(outer);
  const piecesArea = pieces.reduce((sum, piece) => sum + multiPolygonArea(piece), 0);

  if (outerArea <= 0) {
    issues.push("Outer silhouette has no measurable area.");
    return { valid: false, outerArea, piecesArea, unionArea: 0, gapArea: 0, overlapArea: 0, outsideArea: 0, issues };
  }

  const nonEmpty = pieces.filter(piece => multiPolygonArea(piece) > 1e-7);
  const merged = nonEmpty.length ? clipping.union(...nonEmpty.map(asGeometry)) : [];
  const unionArea = multiPolygonArea(merged);
  const uncovered = clipping.difference(asGeometry(outer), asGeometry(merged));
  const outside = clipping.difference(asGeometry(merged), asGeometry(outer));
  const gapArea = multiPolygonArea(uncovered);
  const outsideArea = multiPolygonArea(outside);
  const overlapArea = Math.max(0, piecesArea - unionArea);

  if (nonEmpty.length !== pieces.length) issues.push("One or more pieces are empty or degenerate.");
  if (gapArea / outerArea > tolerance) issues.push("Pieces leave uncovered gaps inside the outer silhouette.");
  if (overlapArea / outerArea > tolerance) issues.push("Pieces overlap each other.");
  if (outsideArea / outerArea > tolerance) issues.push("One or more pieces extend outside the outer silhouette.");

  return { valid: issues.length === 0, outerArea, piecesArea, unionArea, gapArea, overlapArea, outsideArea, issues };
}

/** Clip one piece geometry to a supplied outer silhouette without changing its source asset. */
export function clipToSilhouette(piece: MultiPolygon, silhouette: MultiPolygon): MultiPolygon {
  if (multiPolygonArea(piece) <= 1e-7 || multiPolygonArea(silhouette) <= 1e-7) return [];
  return clipping.intersection(asGeometry(piece), asGeometry(silhouette));
}
