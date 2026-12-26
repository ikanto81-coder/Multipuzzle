import { describe, expect, it } from "vitest";
import { generateIndependentCutPattern, validateIndependentCutPattern, type IndependentStyle } from "./independentCutEngines";

describe("independent Organic, Maze and Dendrite cut engines", () => {
  it.each(["organic", "maze", "dendrite", "handcrafted"] as IndependentStyle[])("%s creates a deterministic reciprocal partition", style => {
    const pattern = generateIndependentCutPattern(style, 64, 2026, 1000, 700);
    const result = validateIndependentCutPattern(pattern);
    if (style === "maze") {
      expect(pattern.mazeTopology).toBeDefined();
      expect(pattern.mazeTopology?.passages).toHaveLength(pattern.mazeTopology!.columns * pattern.mazeTopology!.rows - 1);
    } else expect(pattern.mazeTopology).toBeUndefined();
    expect(result.valid, result.issues.join("\\n")).toBe(true);
    expect(pattern.pieces.length).toBeGreaterThanOrEqual(4);
    expect(pattern.edges.every(edge => edge.ownerPieceIds.length === 1 || edge.ownerPieceIds.length === 2)).toBe(true);
    expect(pattern.edges.some(edge => edge.ownerPieceIds.length === 2)).toBe(true);
    const second = generateIndependentCutPattern(style, 64, 2026, 1000, 700);
    expect(second.pieces.map(piece => piece.path)).toEqual(pattern.pieces.map(piece => piece.path));
  });

  it("produces different geometry families rather than relabeling one generator", () => {
    const organic = generateIndependentCutPattern("organic", 48, 7);
    const maze = generateIndependentCutPattern("maze", 48, 7);
    const dendrite = generateIndependentCutPattern("dendrite", 48, 7);
    const handcrafted = generateIndependentCutPattern("handcrafted", 48, 7);
    expect(organic.pieces.map(p => p.path)).not.toEqual(maze.pieces.map(p => p.path));
    expect(maze.pieces.map(p => p.path)).not.toEqual(dendrite.pieces.map(p => p.path));
    expect(organic.pieces.map(p => p.path)).not.toEqual(dendrite.pieces.map(p => p.path));
    expect(handcrafted.pieces.map(p => p.path)).not.toEqual(organic.pieces.map(p => p.path));
    expect(handcrafted.pieces.map(p => p.path)).not.toEqual(maze.pieces.map(p => p.path));
    expect(handcrafted.pieces.map(p => p.path)).not.toEqual(dendrite.pieces.map(p => p.path));
  });

  it("stores Organic curves once on canonical shared edges", () => {
    const pattern=generateIndependentCutPattern("organic",48,2026,1000,700);
    const curved=pattern.edges.filter(edge=>edge.ownerPieceIds.length===2&&edge.control1&&edge.control2);
    expect(curved.length).toBeGreaterThan(0);
    for(const edge of curved){
      const owners=pattern.pieces.filter(piece=>piece.edges.some(use=>use.edgeId===edge.id));
      expect(owners).toHaveLength(2);
      const uses=owners.map(piece=>piece.edges.find(use=>use.edgeId===edge.id)!);
      expect(uses[0].reversed).not.toBe(uses[1].reversed);
      for(const piece of owners)expect(piece.path).toContain("C ");
    }
    expect(validateIndependentCutPattern(pattern).valid).toBe(true);
  });

  it("keeps all generated edge vertices within board bounds", () => {
    const width=720,height=480;
    for (const style of ["organic","maze","dendrite"] as IndependentStyle[]) {
      const pattern=generateIndependentCutPattern(style,80,91,width,height);
      for (const edge of pattern.edges) for (const p of [edge.a,edge.b]) {
        expect(p.x).toBeGreaterThanOrEqual(0); expect(p.x).toBeLessThanOrEqual(width);
        expect(p.y).toBeGreaterThanOrEqual(0); expect(p.y).toBeLessThanOrEqual(height);
      }
    }
  });
});

describe("independent partition geometry safeguards", () => {
  it("detects overlapping piece outlines instead of relying on summed area alone", () => {
    const pattern=generateIndependentCutPattern("maze",16,31,400,280);
    pattern.pieces[1].path=pattern.pieces[0].path;
    const result=validateIndependentCutPattern(pattern);
    expect(result.valid).toBe(false);
    expect(result.overlapArea).toBeGreaterThan(0);
    expect(result.issues.some(issue=>issue.includes("overlap"))).toBe(true);
  });

  it("rejects piece outlines extending beyond the board", () => {
    const pattern=generateIndependentCutPattern("organic",16,31,400,280);
    pattern.pieces[0].path=pattern.pieces[0].path.replace("M 0 ", "M -20 ");
    const result=validateIndependentCutPattern(pattern);
    expect(result.valid).toBe(false);
    expect(result.issues.some(issue=>issue.includes("bounds"))).toBe(true);
  });
});

describe("independent engine stress fixtures", () => {
  it.each(["organic", "maze", "dendrite"] as IndependentStyle[])("%s preserves a valid partition across preview sizes and seeds", style => {
    for (const count of [12, 32, 96]) {
      for (const seed of [1, 17, 2026]) {
        const pattern = generateIndependentCutPattern(style, count, seed, 900, 600);
        const result = validateIndependentCutPattern(pattern);
        expect(result.valid, `${style} count=${count} seed=${seed}: ${result.issues.join("; ")}`).toBe(true);
        expect(pattern.pieces.length).toBeGreaterThanOrEqual(count - 2);
        expect(result.coverage).toBeCloseTo(1, 3);
        expect(result.overlapArea).toBeLessThan(1);
        expect(result.issues.some(issue => issue.includes("bounds"))).toBe(false);
      }
    }
  });
});

describe("independent Handcrafted engine", () => {
  it("creates controlled irregular curved shared seams", () => {
    const pattern = generateIndependentCutPattern("handcrafted", 56, 73, 1000, 700);
    const curved = pattern.edges.filter(edge => edge.ownerPieceIds.length === 2 && edge.control1 && edge.control2);
    expect(curved.length).toBeGreaterThan(0);
    expect(curved.every(edge => edge.kind === "handcrafted")).toBe(true);
    expect(validateIndependentCutPattern(pattern).valid).toBe(true);
  });
});
