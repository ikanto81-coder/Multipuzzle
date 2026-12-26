import { describe, expect, it } from "vitest";
import { multiPolygonArea, svgPathToMultiPolygon } from "./figuralGeometry";
import { standardSilhouettes } from "./standardSilhouettes";
import { createFigureGroup, validateFigureGroupManifest, type FigureGroupManifest } from "./figureGroups";

describe("standard silhouette catalog", () => {
  it("contains all requested permanent standard silhouettes", () => {
    expect(standardSilhouettes.map(item => item.id)).toEqual([
      "square","rectangle","circle","ellipse","triangle","pentagon","hexagon","diamond",
      "amoeba","star","sun","apple","pear","car","grader","guitar","saxophone","electric-guitar","piano"
    ]);
  });

  it("provides closed, measurable geometry for every standard silhouette", () => {
    for (const silhouette of standardSilhouettes) {
      const geometry = svgPathToMultiPolygon(silhouette.path, 24);
      expect(geometry.length, silhouette.id).toBeGreaterThan(0);
      expect(multiPolygonArea(geometry), silhouette.id).toBeGreaterThan(1000);
      for (const polygon of geometry) for (const ring of polygon) {
        expect(ring[0], silhouette.id).toEqual(ring[ring.length - 1]);
      }
    }
  });
});

describe("admin-defined thematic puzzle groups", () => {
  const empty: FigureGroupManifest = { schemaVersion: 1, groups: [] };
  it("creates a music instrument pack inside a guitar silhouette", () => {
    const result = createFigureGroup(empty, {
      name: "Müzik grubu", description: "Enstrüman temalı puzzle",
      outerSilhouetteId: "guitar", innerFigureIds: ["saxophone","electric-guitar","piano"]
    }, "2026-12-26T12:00:00.000Z");
    expect(result.groups[0].outerSilhouetteId).toBe("guitar");
    expect(result.groups[0].innerFigureIds).toEqual(["saxophone","electric-guitar","piano"]);
    expect(validateFigureGroupManifest(result)).toEqual([]);
  });
  it("rejects empty inner groups and duplicate group names", () => {
    expect(() => createFigureGroup(empty, { name: "Boş", outerSilhouetteId: "guitar", innerFigureIds: [] })).toThrow("En az bir iç figür");
    const first = createFigureGroup(empty, { name: "Müzik", outerSilhouetteId: "guitar", innerFigureIds: ["piano"] });
    expect(() => createFigureGroup(first, { name: "Müzik", outerSilhouetteId: "guitar", innerFigureIds: ["piano"] })).toThrow("zaten mevcut");
  });
});
