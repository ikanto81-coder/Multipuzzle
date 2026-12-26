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

/** Intersection area for two arbitrary polygon sets; used for pairwise overlap preflight. */
export function intersectionArea(first: MultiPolygon, second: MultiPolygon): number {
  if (!first.length || !second.length) return 0;
  return multiPolygonArea(clipping.intersection(asGeometry(first), asGeometry(second)));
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

/** Convert a closed SVG path (M/L/C/Z absolute commands) into polygon-clipping coordinates. */
export function svgPathToMultiPolygon(path: string, curveSteps = 16): MultiPolygon {
  const tokens = path.match(/[MLCZ]|-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/g) ?? [];
  const rings: Ring[] = [];
  let index = 0, command = "", current: Coordinate = [0, 0], start: Coordinate = [0, 0], ring: Ring = [];
  const readPoint = (): Coordinate => {
    const x = Number(tokens[index++]), y = Number(tokens[index++]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error("SVG path contains invalid coordinates.");
    return [x, y];
  };
  const finishRing = () => {
    if (ring.length >= 3) {
      if (ring[0][0] !== ring[ring.length - 1][0] || ring[0][1] !== ring[ring.length - 1][1]) ring.push(ring[0]);
      if (ring.length >= 4) rings.push(ring);
    }
    ring = [];
  };
  while (index < tokens.length) {
    const token = tokens[index++];
    if (token === "M") {
      finishRing();
      current = readPoint(); start = current; ring = [current]; command = "L";
    } else if (token === "L") {
      current = readPoint(); ring.push(current); command = "L";
    } else if (token === "C") {
      const c1 = readPoint(), c2 = readPoint(), end = readPoint(), origin = current;
      for (let step = 1; step <= Math.max(2, curveSteps); step++) {
        const t = step / Math.max(2, curveSteps), u = 1 - t;
        ring.push([
          u*u*u*origin[0] + 3*u*u*t*c1[0] + 3*u*t*t*c2[0] + t*t*t*end[0],
          u*u*u*origin[1] + 3*u*u*t*c1[1] + 3*u*t*t*c2[1] + t*t*t*end[1]
        ]);
      }
      current = end; command = "L";
    } else if (token === "Z") {
      finishRing(); current = start; command = "";
    } else {
      throw new Error(`Unsupported SVG path command near ${command || token}.`);
    }
  }
  finishRing();
  if (!rings.length) throw new Error("SVG path contains no closed contours.");

  const signedArea = (points: Ring) => points.reduce((sum, point, i) => {
    const next = points[(i + 1) % points.length];
    return sum + point[0] * next[1] - next[0] * point[1];
  }, 0) / 2;
  const pointInRing = (point: Coordinate, polygon: Ring) => {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const a = polygon[i], b = polygon[j];
      if ((a[1] > point[1]) !== (b[1] > point[1]) &&
          point[0] < (b[0] - a[0]) * (point[1] - a[1]) / ((b[1] - a[1]) || 1e-12) + a[0]) inside = !inside;
    }
    return inside;
  };
  const metadata = rings.map((points, ringIndex) => ({
    points, ringIndex, area: Math.abs(signedArea(points)), depth: 0
  }));
  for (const item of metadata) {
    item.depth = metadata.filter(other => other !== item && other.area > item.area && pointInRing(item.points[0], other.points)).length;
  }
  const polygons: MultiPolygon = [];
  const outerByIndex = new Map<number, Polygon>();
  for (const item of metadata.filter(entry => entry.depth % 2 === 0)) {
    const polygon: Polygon = [item.points];
    polygons.push(polygon);
    outerByIndex.set(item.ringIndex, polygon);
  }
  for (const item of metadata.filter(entry => entry.depth % 2 === 1)) {
    const parents = metadata.filter(parent => parent.depth === item.depth - 1 && parent.area > item.area && pointInRing(item.points[0], parent.points))
      .sort((a, b) => a.area - b.area);
    const parent = parents[0];
    const polygon = parent ? outerByIndex.get(parent.ringIndex) : undefined;
    if (polygon) polygon.push(item.points);
  }
  return polygons;
}

/** Serialize polygon-clipping coordinates as closed SVG subpaths. */
export function multiPolygonToSvgPath(geometry: MultiPolygon): string {
  return geometry.map(polygon => polygon.map(ring => {
    if (!ring.length) return "";
    return `M ${ring.map(point => `${Number(point[0].toFixed(3))} ${Number(point[1].toFixed(3))}`).join(" L ")} Z`;
  }).filter(Boolean).join(" ")).filter(Boolean).join(" ");
}
