import { describe, expect, it } from "vitest";
import { generateIndependentCutPattern, validateIndependentCutPattern } from "./independentCutEngines";
import { generateStyleCutPattern, validateStyleCutPattern } from "./styleAdapters";
import {
  fillRemainderWithCells,
  multiPolygonArea,
  subtractMotifs,
  unionMotifs,
  validateFiguralPartition,
  type MultiPolygon
} from "./figuralGeometry";
import { validateManufacturingPreflight } from "./manufacturingPreflight";

const square: MultiPolygon = [[[[0, 0], [100, 0], [100, 100], [0, 100], [0, 0]]]];
const leftCell: MultiPolygon = [[[[0, 0], [50, 0], [50, 100], [0, 100], [0, 0]]]];
const rightCell: MultiPolygon = [[[[50, 0], [100, 0], [100, 100], [50, 100], [50, 0]]]];
const motif: MultiPolygon = [[[[10, 10], [35, 10], [35, 35], [10, 35], [10, 10]]]];

describe("independent style engines", () => {
  it.each(["organic", "maze", "dendrite"] as const)(
    "%s creates a deterministic, valid shared-edge partition",
    style => {
      const first = generateIndependentCutPattern(style, 24, 91);
      const second = generateIndependentCutPattern(style, 24, 91);

      expect(first.pieces.map(piece => piece.path)).toEqual(second.pieces.map(piece => piece.path));
      expect(first.pieces.length).toBeGreaterThanOrEqual(4);
      expect(validateIndependentCutPattern(first).valid).toBe(true);
    }
  );

  it.each(["organic", "maze", "dendrite", "voronoi"] as const)(
    "%s is routed through its style adapter",
    style => {
      const pattern = generateStyleCutPattern(style, 24, 17);
      expect(pattern.style).toBe(style);
      expect(validateStyleCutPattern(pattern).valid).toBe(true);
    }
  );

  it.each(["amoeba", "coral"] as const)(
    "organic %s profile is deterministic and geometrically distinct",
    variant => {
      const first = generateIndependentCutPattern("organic", 32, 73, 1000, 700, variant);
      const second = generateIndependentCutPattern("organic", 32, 73, 1000, 700, variant);
      expect(first.pieces.map(piece => piece.path)).toEqual(second.pieces.map(piece => piece.path));
      expect(validateIndependentCutPattern(first).valid).toBe(true);
    }
  );

  it("keeps Amoeba and Coral as separately selectable geometry profiles", () => {
    const amoeba = generateIndependentCutPattern("organic", 32, 73, 1000, 700, "amoeba");
    const coral = generateIndependentCutPattern("organic", 32, 73, 1000, 700, "coral");
    expect(amoeba.pieces.map(piece => piece.path)).not.toEqual(coral.pieces.map(piece => piece.path));
  });

  it("builds a connected maze spanning tree", () => {
    const pattern = generateIndependentCutPattern("maze", 30, 12);
    const topology = pattern.mazeTopology;
    expect(topology).toBeDefined();
    if (!topology) return;

    const total = topology.columns * topology.rows;
    expect(topology.passages).toHaveLength(total - 1);

    const visited = new Set<number>([topology.entrance]);
    const queue = [topology.entrance];
    while (queue.length) {
      const current = queue.shift()!;
      for (const edge of topology.passages) {
        const next = edge.from === current ? edge.to : edge.to === current ? edge.from : -1;
        if (next >= 0 && !visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      }
    }
    expect(visited.size).toBe(total);
  });
});

describe("figural partition geometry", () => {
  it("fills a silhouette after motif clipping and remainder partitioning", () => {
    const clippedMotifs = unionMotifs(square, [motif]);
    const remainder = subtractMotifs(square, clippedMotifs);
    const remainderPieces = fillRemainderWithCells(remainder, [leftCell, rightCell]);
    const result = validateFiguralPartition(square, [clippedMotifs, ...remainderPieces]);

    expect(multiPolygonArea(clippedMotifs)).toBe(625);
    expect(result.valid).toBe(true);
    expect(result.gapArea).toBeCloseTo(0, 5);
    expect(result.overlapArea).toBeCloseTo(0, 5);
    expect(result.outsideArea).toBeCloseTo(0, 5);
  });

  it("rejects an incomplete silhouette partition", () => {
    const result = validateFiguralPartition(square, [leftCell]);
    expect(result.valid).toBe(false);
    expect(result.gapArea).toBeGreaterThan(0);
  });
});

describe("manufacturing preflight", () => {
  const profile = {
    units: "mm" as const,
    kerfMm: 0.2,
    minimumPieceAreaMm2: 20,
    minimumPieceWidthMm: 5,
    minimumFeatureMm: 1
  };

  it("accepts a closed piece that satisfies nominal dimensional limits", () => {
    const result = validateManufacturingPreflight([square], profile);
    expect(result.status).toBe("preflight-only");
    expect(result.valid).toBe(true);
    expect(result.totalAreaMm2).toBe(10000);
  });

  it("rejects a piece below the minimum area", () => {
    const tiny: MultiPolygon = [[[[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]]]];
    const result = validateManufacturingPreflight([tiny], profile);
    expect(result.valid).toBe(false);
    expect(result.issues.some(issue => issue.includes("minimum area"))).toBe(true);
  });
});
