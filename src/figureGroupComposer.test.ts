import { describe, expect, it } from "vitest";
import { createFigureGroup, type FigureGroupManifest } from "./figureGroups";
import { generateFigureGroupPartition } from "./figureGroupComposer";

describe("admin thematic puzzle package generation", () => {
  it("creates a guitar-based instrument puzzle with figural and filler pieces", () => {
    const manifest: FigureGroupManifest = { schemaVersion: 1, groups: [] };
    const group = createFigureGroup(manifest, {
      name: "Music instruments",
      outerSilhouetteId: "guitar",
      innerFigureIds: ["saxophone", "electric-guitar", "piano"]
    }).groups[0];
    const result = generateFigureGroupPartition(group, 72, 17);
    expect(result.outer.length).toBeGreaterThan(0);
    expect(result.pieces.length).toBeGreaterThan(8);
    expect(result.pieces.filter(piece => piece.kind === "inner-figure").map(piece => piece.id)).toEqual(["saxophone", "electric-guitar", "piano"]);
    expect(result.pieces.some(piece => piece.kind === "filler")).toBe(true);
    expect(result.pieces.every(piece => piece.geometry.length > 0)).toBe(true);
    expect(result.validation.valid).toBe(true);
  });
});
