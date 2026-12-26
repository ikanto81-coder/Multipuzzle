import { describe, expect, it } from "vitest";
import { validateManufacturingPreflight, validatePiecePaintColorBudget, type ManufacturingProfile } from "./integrations/future-combined/manufacturingPreflight";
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

  it("detects a narrow diagonal piece using its true caliper width", () => {
    const root = Math.SQRT1_2, cx = 50, cy = 50, halfLength = 50, halfWidth = 2;
    const u = [root, root], v = [-root, root];
    const point = (along: number, across: number): [number, number] =>
      [cx + along * u[0] + across * v[0], cy + along * u[1] + across * v[1]];
    const diagonal: MultiPolygon = [[[
      point(-halfLength, -halfWidth), point(halfLength, -halfWidth),
      point(halfLength, halfWidth), point(-halfLength, halfWidth),
      point(-halfLength, -halfWidth)
    ]]];
    const result = validateManufacturingPreflight([diagonal], profile);
    expect(result.valid).toBe(false);
    expect(result.issues.some(issue => issue.includes("too narrow"))).toBe(true);
  });

  it("rejects infinite manufacturing profile values", () => {
    const result = validateManufacturingPreflight([square], { ...profile, minimumFeatureMm: Infinity });
    expect(result.valid).toBe(false);
    expect(result.issues.some(issue => issue.includes("finite value"))).toBe(true);
  });
  it("allows at most three distinct paint colors in a merged piece", () => {
    expect(validatePiecePaintColorBudget({ pieceA: ["#fff", "#000", "#f00"] }).valid).toBe(true);
    expect(validatePiecePaintColorBudget({ pieceA: ["#fff", "#fff", "#000", "#f00"] }).valid).toBe(true);
    const rejected = validatePiecePaintColorBudget({ pieceA: ["#fff", "#000", "#f00", "#0f0"] });
    expect(rejected.valid).toBe(false);
    expect(rejected.issues[0]).toContain("maximum is 3");
  });

  it("rejects invalid paint-color budgets", () => {
    expect(validatePiecePaintColorBudget({ pieceA: ["#fff"] }, 0).valid).toBe(false);
  });

});
