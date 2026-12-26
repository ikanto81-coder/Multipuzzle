import { multiPolygonArea, type MultiPolygon } from "../../../figuralGeometry";

type Point2D = [number, number];

function convexHull(points: Point2D[]): Point2D[] {
  const sorted = [...new Map(points.map(point => [`${point[0]},${point[1]}`, point])).values()]
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (sorted.length <= 2) return sorted;
  const cross = (o: Point2D, a: Point2D, b: Point2D) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: Point2D[] = [];
  for (const point of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0) lower.pop();
    lower.push(point);
  }
  const upper: Point2D[] = [];
  for (const point of [...sorted].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0) upper.pop();
    upper.push(point);
  }
  lower.pop(); upper.pop();
  return [...lower, ...upper];
}

/** Minimum caliper width catches narrow diagonal pieces that an axis-aligned box misses. */
function minimumPolygonWidth(polygon: MultiPolygon[number]): number {
  const outer = polygon[0];
  if (!outer || outer.length < 4) return 0;
  const hull = convexHull(outer.slice(0, -1));
  if (hull.length < 3) return 0;
  let minimum = Infinity;
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i], b = hull[(i + 1) % hull.length];
    const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy);
    if (length <= 1e-9) continue;
    const nx = -dy / length, ny = dx / length;
    const projections = hull.map(point => point[0] * nx + point[1] * ny);
    minimum = Math.min(minimum, Math.max(...projections) - Math.min(...projections));
  }
  return Number.isFinite(minimum) ? minimum : 0;
}

export type ManufacturingProfile = {
  units: "mm";
  kerfMm: number;
  minimumPieceAreaMm2: number;
  minimumPieceWidthMm: number;
  minimumFeatureMm: number;
};

export type ManufacturingPreflight = {
  status: "preflight-only";
  valid: boolean;
  pieceCount: number;
  totalAreaMm2: number;
  issues: string[];
};

/**
 * Dimensional preflight only. It deliberately does not claim kerf compensation
 * or machine readiness; paths must still be offset and verified for the target cutter.
 */
export function validateManufacturingPreflight(
  pieces: MultiPolygon[],
  profile: ManufacturingProfile
): ManufacturingPreflight {
  const issues: string[] = [];
  if (!Number.isFinite(profile.kerfMm) || !(profile.kerfMm > 0)) issues.push("Kerf must be a finite value greater than zero.");
  if (!Number.isFinite(profile.minimumPieceAreaMm2) || !(profile.minimumPieceAreaMm2 > 0)) issues.push("Minimum piece area must be a finite value greater than zero.");
  if (!Number.isFinite(profile.minimumPieceWidthMm) || !(profile.minimumPieceWidthMm > 0)) issues.push("Minimum piece width must be a finite value greater than zero.");
  if (!Number.isFinite(profile.minimumFeatureMm) || !(profile.minimumFeatureMm > 0)) issues.push("Minimum feature size must be a finite value greater than zero.");

  let totalAreaMm2 = 0;
  pieces.forEach((piece, index) => {
    const area = multiPolygonArea(piece);
    totalAreaMm2 += area;
    if (!Number.isFinite(area) || area <= 0) {
      issues.push(`Piece ${index + 1} has no measurable area.`);
      return;
    }
    if (area < profile.minimumPieceAreaMm2) {
      issues.push(`Piece ${index + 1} is below the minimum area (${area.toFixed(2)} mm²).`);
    }
    let minimumWidth = Infinity;
    for (const polygon of piece) for (const ring of polygon) {
      if (ring.length < 4 || ring[0][0] !== ring[ring.length - 1][0] || ring[0][1] !== ring[ring.length - 1][1]) {
        issues.push(`Piece ${index + 1} contains an open contour.`);
      }
      for (let i = 0; i < ring.length - 1; i++) {
        const [x, y] = ring[i], [nx, ny] = ring[i + 1];
        if (![x, y, nx, ny].every(Number.isFinite)) {
          issues.push(`Piece ${index + 1} contains a non-finite coordinate.`);
          continue;
        }

        const length = Math.hypot(nx - x, ny - y);
        if (length > 1e-7 && length < profile.minimumFeatureMm) {
          issues.push(`Piece ${index + 1} has a contour segment below the minimum feature size (${length.toFixed(3)} mm).`);
        }
      }
      minimumWidth = Math.min(minimumWidth, minimumPolygonWidth(polygon));
    }
    const width = minimumWidth;
    const requiredWidth = Math.max(profile.minimumPieceWidthMm, profile.minimumFeatureMm + 2 * profile.kerfMm);
    if (Number.isFinite(width) && width < requiredWidth) {
      issues.push(`Piece ${index + 1} is too narrow for the selected kerf and feature limits (${width.toFixed(2)} mm; need ${requiredWidth.toFixed(2)} mm).`);
    }
  });
  return { status: "preflight-only", valid: issues.length === 0, pieceCount: pieces.length, totalAreaMm2, issues };
}

export type PiecePaintColorAudit = { valid: boolean; maximumColors: number; issues: string[] };

/** Laser-production rule: a merged puzzle piece may contain at most three distinct paint colors. */
export function validatePiecePaintColorBudget(
  pieceColors: Record<string, string[]>,
  maximumColors = 3
): PiecePaintColorAudit {
  const issues: string[] = [];
  if (!Number.isInteger(maximumColors) || maximumColors < 1) {
    return { valid: false, maximumColors, issues: ["Maximum paint-color count must be a positive integer."] };
  }
  for (const [pieceId, colors] of Object.entries(pieceColors)) {
    const unique = new Set(colors.map(color => color.trim().toLowerCase()).filter(Boolean));
    if (unique.size > maximumColors) {
      issues.push(`Piece ${pieceId} contains ${unique.size} distinct paint colors; maximum is ${maximumColors}.`);
    }
  }
  return { valid: issues.length === 0, maximumColors, issues };
}
