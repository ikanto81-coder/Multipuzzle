import { multiPolygonArea, type MultiPolygon } from "./figuralGeometry";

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
  if (!(profile.kerfMm > 0)) issues.push("Kerf must be greater than zero.");
  if (!(profile.minimumPieceAreaMm2 > 0)) issues.push("Minimum piece area must be greater than zero.");
  if (!(profile.minimumPieceWidthMm > 0)) issues.push("Minimum piece width must be greater than zero.");
  if (!(profile.minimumFeatureMm > 0)) issues.push("Minimum feature size must be greater than zero.");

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
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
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
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
        minY = Math.min(minY, y); maxY = Math.max(maxY, y);
        const length = Math.hypot(nx - x, ny - y);
        if (length > 1e-7 && length < profile.minimumFeatureMm) {
          issues.push(`Piece ${index + 1} has a contour segment below the minimum feature size (${length.toFixed(3)} mm).`);
        }
      }
    }
    const width = Math.min(maxX - minX, maxY - minY);
    const requiredWidth = Math.max(profile.minimumPieceWidthMm, profile.minimumFeatureMm + 2 * profile.kerfMm);
    if (Number.isFinite(width) && width < requiredWidth) {
      issues.push(`Piece ${index + 1} is too narrow for the selected kerf and feature limits (${width.toFixed(2)} mm; need ${requiredWidth.toFixed(2)} mm).`);
    }
  });
  return { status: "preflight-only", valid: issues.length === 0, pieceCount: pieces.length, totalAreaMm2, issues };
}
