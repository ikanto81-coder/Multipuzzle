import { describe, expect, it } from "vitest";
import {
  composeTemplates,
  clipCompositionToSilhouette,
  validateSilhouetteComposition,
  compositionArea,
  transformTemplateGeometry,
  validateComposition,
  type ComposableTemplate
} from "./templateComposition";
import type { MultiPolygon } from "./figuralGeometry";

const square = (x: number, y: number, size: number): MultiPolygon => [[[
  [x, y], [x + size, y], [x + size, y + size], [x, y + size], [x, y]
]]];

const left: ComposableTemplate = {
  id: "left-half", version: 1, name: "Left half", style: "handcrafted",
  width: 50, height: 100, pieces: [square(0, 0, 50).map(poly => poly.map(ring => ring.map(([x, y]) => [x, y * 2] as [number, number])))]
};
const right: ComposableTemplate = {
  id: "right-half", version: 1, name: "Right half", style: "maze",
  width: 50, height: 100, pieces: [square(0, 0, 50).map(poly => poly.map(ring => ring.map(([x, y]) => [x + 50, y * 2] as [number, number])))]
};

describe("composable template geometry", () => {
  it("transforms template-local coordinates deterministically", () => {
    const result = transformTemplateGeometry(square(0, 0, 10), { x: 20, y: 30, scale: 2, rotation: 90 });
    expect(result[0][0][0][0]).toBeCloseTo(20);
    expect(result[0][0][0][1]).toBeCloseTo(30);
    expect(result[0][0][1][0]).toBeCloseTo(20);
    expect(result[0][0][1][1]).toBeCloseTo(50);
  });

  it("combines independent prepared styles on one board", () => {
    const composition = composeTemplates(
      [left, right],
      [
        { templateId: "left-half", transform: { x: 0, y: 0, scale: 1, rotation: 0 } },
        { templateId: "right-half", transform: { x: 0, y: 0, scale: 1, rotation: 0 } }
      ],
      100, 100
    );
    expect(composition.pieces).toHaveLength(2);
    expect(compositionArea(composition)).toBeCloseTo(10000);
    expect(validateComposition(composition).valid).toBe(true);
  });

  it("rejects overlapping or incomplete combinations", () => {
    const composition = composeTemplates(
      [left],
      [{ templateId: "left-half", transform: { x: 0, y: 0, scale: 1, rotation: 0 } }],
      100, 100
    );
    expect(validateComposition(composition).valid).toBe(false);
  });

  it("rejects references to missing templates", () => {
    expect(() => composeTemplates([], [
      { templateId: "missing", transform: { x: 0, y: 0, scale: 1, rotation: 0 } }
    ], 100, 100)).toThrow("Unknown template");
  });
});
  it("clips a composed cut plan to a reviewed outer silhouette", () => {
    const composition = composeTemplates(
      [left, right],
      [
        { templateId: "left-half", transform: { x: 0, y: 0, scale: 1, rotation: 0 } },
        { templateId: "right-half", transform: { x: 0, y: 0, scale: 1, rotation: 0 } }
      ],
      100, 100
    );
    const silhouette: MultiPolygon = [[[
      [10, 10], [90, 10], [90, 90], [10, 90], [10, 10]
    ]]];
    const clipped = clipCompositionToSilhouette(composition, silhouette);
    expect(clipped.pieces).toHaveLength(2);
    expect(compositionArea(clipped)).toBeCloseTo(6400);
    expect(validateSilhouetteComposition(clipped, silhouette).valid).toBe(true);
    expect(validateComposition(composition).valid).toBe(true);
  });

