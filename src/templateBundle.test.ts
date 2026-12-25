import { describe, expect, it } from "vitest";
import { isTemplateBundleSelectable, validateTemplateBundle, type TemplateBundle } from "./templateBundle";

const previewBundle: TemplateBundle = {
  id: "na-mountain.reindeer.v1",
  version: 1,
  name: "Reindeer / North American wildlife",
  dimensions: { width: 1000, height: 700, viewBox: "0 0 1000 700" },
  outer: { category: "north-american-mountain", assetPath: "/templates/reindeer/silhouette.svg", closedContour: true },
  inner: { category: "north-american-mountain", geometryPath: "/templates/reindeer/inner-geometry.json", pieceCount: 80, status: "preview-only" },
  artworkOptions: [
    { id: "mountain-forest", mode: "thematic-fill", assetPath: "/templates/reindeer/mountain-forest.svg", width: 1000, height: 700 },
    { id: "reindeer-full-figure", mode: "full-figure", assetPath: "/templates/reindeer/reindeer-full-figure.svg", width: 1000, height: 700 }
  ],
  validation: {
    outerContour: true, innerContours: false, completeCoverage: false, noGaps: false,
    noOverlaps: false, sharedEdges: false, artworkAlignment: true, manufacturingPreflight: false
  },
  status: "preview-only"
};

describe("fixed template bundle contract", () => {
  it("accepts a structurally valid preview bundle without making it selectable", () => {
    expect(validateTemplateBundle(previewBundle)).toEqual([]);
    expect(isTemplateBundleSelectable(previewBundle)).toBe(false);
  });

  it("allows selection only after every geometry, artwork and manufacturing gate passes", () => {
    const validated: TemplateBundle = {
      ...previewBundle,
      inner: { ...previewBundle.inner, status: "validated" },
      validation: {
        outerContour: true, innerContours: true, completeCoverage: true, noGaps: true,
        noOverlaps: true, sharedEdges: true, artworkAlignment: true, manufacturingPreflight: true
      },
      status: "validated"
    };
    expect(validateTemplateBundle(validated)).toEqual([]);
    expect(isTemplateBundleSelectable(validated)).toBe(true);
  });

  it("rejects artwork with mismatched canvas dimensions", () => {
    const invalid = {
      ...previewBundle,
      artworkOptions: [{ ...previewBundle.artworkOptions[0], width: 1200 }]
    };
    expect(validateTemplateBundle(invalid).some(issue => issue.includes("dimensions do not match"))).toBe(true);
  });

  it("rejects a bundle falsely marked validated when a gate is missing", () => {
    const invalid = {
      ...previewBundle,
      status: "validated" as const,
      inner: { ...previewBundle.inner, status: "validated" as const }
    };
    expect(validateTemplateBundle(invalid).some(issue => issue.includes("missing required check"))).toBe(true);
    expect(isTemplateBundleSelectable(invalid)).toBe(false);
  });
});
