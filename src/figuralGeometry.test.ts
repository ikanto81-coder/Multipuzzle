import { describe, expect, it } from "vitest";
import {
  fillRemainderWithCells,
  multiPolygonArea,
  subtractMotifs,
  unionMotifs,
  validateFiguralPartition,
  svgPathToMultiPolygon,
  multiPolygonToSvgPath,
  type MultiPolygon
} from "./figuralGeometry";

const outer: MultiPolygon = [[[[0, 0], [100, 0], [100, 100], [0, 100], [0, 0]]]];
const leftMotif: MultiPolygon = [[[[10, 10], [40, 10], [40, 40], [10, 40], [10, 10]]]];
const rightMotif: MultiPolygon = [[[[60, 10], [90, 10], [90, 40], [60, 40], [60, 10]]]];

describe("figural boolean geometry", () => {
  it("clips motif geometry to the fixed outer silhouette", () => {
    const crossingMotif: MultiPolygon = [[[[80, 80], [120, 80], [120, 120], [80, 120], [80, 80]]]];
    const clipped = unionMotifs(outer, [crossingMotif]);
    expect(multiPolygonArea(clipped)).toBeCloseTo(400);
    expect(validateFiguralPartition(outer, [clipped]).outsideArea).toBeCloseTo(0);
  });

  it("unions motif regions before calculating the remaining area", () => {
    const overlap: MultiPolygon = [[[[30, 10], [55, 10], [55, 40], [30, 40], [30, 10]]]];
    const motifs = unionMotifs(outer, [leftMotif, overlap]);
    const remainder = subtractMotifs(outer, motifs);
    expect(multiPolygonArea(motifs)).toBeCloseTo(1350);
    expect(multiPolygonArea(remainder) + multiPolygonArea(motifs)).toBeCloseTo(10000);
  });

  it("fills the free region with clipped cells and detects a complete partition", () => {
    const motifs = unionMotifs(outer, [leftMotif, rightMotif]);
    const remainder = subtractMotifs(outer, motifs);
    const cells: MultiPolygon[] = [
      [[[[0, 0], [50, 0], [50, 100], [0, 100], [0, 0]]]],
      [[[[50, 0], [100, 0], [100, 100], [50, 100], [50, 0]]]]
    ];
    const filler = fillRemainderWithCells(remainder, cells);
    const result = validateFiguralPartition(outer, [motifs, ...filler]);
    expect(result.valid).toBe(true);
    expect(result.gapArea).toBeCloseTo(0);
    expect(result.overlapArea).toBeCloseTo(0);
    expect(result.outsideArea).toBeCloseTo(0);
  });

  it("rejects gaps, overlaps and pieces outside the silhouette", () => {
    const outside: MultiPolygon = [[[[95, 95], [110, 95], [110, 110], [95, 110], [95, 95]]]];
    const result = validateFiguralPartition(outer, [leftMotif, outside]);
    expect(result.valid).toBe(false);
    expect(result.issues.length).toBeGreaterThan(0);
  });
});

describe("SVG contour geometry conversion", () => {
  it("preserves holes and disconnected outer components", () => {
    const path = "M 0 0 L 100 0 L 100 100 L 0 100 Z M 25 25 L 75 25 L 75 75 L 25 75 Z M 150 0 L 200 0 L 200 50 L 150 50 Z";
    const geometry = svgPathToMultiPolygon(path);
    expect(geometry).toHaveLength(2);
    expect(geometry[0]).toHaveLength(2);
    expect(multiPolygonArea(geometry)).toBeCloseTo(10000);
  });

  it("flattens cubic curves and serializes closed subpaths", () => {
    const geometry = svgPathToMultiPolygon("M 0 0 C 0 100 100 100 100 0 L 0 0 Z", 12);
    expect(geometry[0][0].length).toBeGreaterThan(10);
    const roundTrip = svgPathToMultiPolygon(multiPolygonToSvgPath(geometry));
    expect(multiPolygonArea(roundTrip)).toBeCloseTo(multiPolygonArea(geometry), 1);
  });
});
