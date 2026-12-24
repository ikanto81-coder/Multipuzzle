import { describe, expect, it } from "vitest";
import { validateManufacturingPreflight, type ManufacturingProfile } from "./manufacturingPreflight";
import type { MultiPolygon } from "./figuralGeometry";

const profile: ManufacturingProfile = {
  units: "mm",
  kerfMm: 0.2,
  minimumPieceAreaMm2: 100,
  minimumPieceWidthMm: 5,
  minimumFeatureMm: 1
};
const square: MultiPolygon = [[[[0,0],[20,0],[20,20],[0,20],[0,0]]]];

describe("manufacturing dimensional preflight", () => {
  it("accepts a piece that meets nominal dimensional limits", () => {
    const result = validateManufacturingPreflight([square], profile);
    expect(result.valid).toBe(true);
    expect(result.status).toBe("preflight-only");
    expect(result.totalAreaMm2).toBe(400);
  });

  it("rejects undersized pieces and narrow features", () => {
    const narrow: MultiPolygon = [[[[0,0],[2,0],[2,20],[0,20],[0,0]]]];
    const result = validateManufacturingPreflight([narrow], profile);
    expect(result.valid).toBe(false);
    expect(result.issues.some(issue => issue.includes("too narrow"))).toBe(true);
  });

  it("rejects open contours and invalid profile values", () => {
    const open: MultiPolygon = [[[[0,0],[20,0],[20,20],[0,20]]]];
    const result = validateManufacturingPreflight([open], { ...profile, kerfMm: 0 });
    expect(result.valid).toBe(false);
    expect(result.issues.some(issue => issue.includes("open contour"))).toBe(true);
    expect(result.issues.some(issue => issue.includes("Kerf"))).toBe(true);
  });
});
