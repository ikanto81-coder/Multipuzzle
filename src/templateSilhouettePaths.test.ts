import { describe, expect, it } from "vitest";
import { fixedTemplates } from "./templateCatalog";
import { getTemplateSilhouettePath } from "./templateSilhouettePaths";
import { multiPolygonArea, svgPathToMultiPolygon } from "./figuralGeometry";

describe("fixed template silhouette geometry", () => {
  it("provides a non-empty, parseable closed contour for every catalog template", () => {
    for (const template of fixedTemplates) {
      const path = getTemplateSilhouettePath(template.id);
      expect(path.length, template.id).toBeGreaterThan(20);
      const geometry = svgPathToMultiPolygon(path, 24);
      expect(geometry.length, template.id).toBeGreaterThan(0);
      expect(multiPolygonArea(geometry), template.id).toBeGreaterThan(1000);
      for (const polygon of geometry) for (const ring of polygon) {
        expect(ring.length, template.id).toBeGreaterThanOrEqual(4);
        expect(ring[0], template.id).toEqual(ring[ring.length - 1]);
      }
    }
  });
});
