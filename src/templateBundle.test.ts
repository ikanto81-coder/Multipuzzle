import { describe, expect, it } from "vitest";
import { isTemplateBundleSelectable, validateTemplateBundle, type TemplateBundle } from "./templateBundle";

const previewBundle: TemplateBundle = {
  id: "na-mountain.reindeer.v1",
  version: 1,
  name: "Reindeer / North American wildlife",
  dimensions: { width: 1000, height: 700, viewBox: "0 0 1000 700" },
  outer: { category: "forest", assetPath: "/templates/reindeer/silhouette.svg", closedContour: true, provenance: { sourceUrl: "https://example.org/reindeer.svg", licenseId: "CC0-1.0", commercialUseAllowed: true } },
  inner: { category: "north-american-mountain", pieceCount: 72, status: "preview-only", provenance: { kind: "generated", generatorId: "north-american-wildlife-v1" } },
  artworkOptions: [
    { id: "mountain-forest", mode: "thematic-fill", assetPath: "/templates/reindeer/mountain-forest.svg", width: 1000, height: 700, provenance: { sourceUrl: "https://example.org/mountain.svg", licenseId: "CC0-1.0", commercialUseAllowed: true } },
    { id: "reindeer-full-figure", mode: "full-figure", assetPath: "/templates/reindeer/reindeer-full-figure.svg", width: 1000, height: 700, provenance: { sourceUrl: "https://example.org/full-figure.svg", licenseId: "CC0-1.0", commercialUseAllowed: true } }
  ],
  validation: {
    outerContour: true, innerContours: false, completeCoverage: false, noGaps: false,
    noOverlaps: false, sharedEdges: false, artworkAlignment: true, licensesApproved: true
  },
  status: "preview-only"
};

describe("fixed template bundle contract", () => {
  it("accepts a structurally valid preview bundle without making it selectable", () => {
    expect(validateTemplateBundle(previewBundle)).toEqual([]);
    expect(isTemplateBundleSelectable(previewBundle)).toBe(false);
  });

  it("allows selection after geometry, artwork and license gates pass", () => {
    const validated: TemplateBundle = {
      ...previewBundle,
      inner: { ...previewBundle.inner, status: "validated" },
      validation: {
        outerContour: true, innerContours: true, completeCoverage: true, noGaps: true,
        noOverlaps: true, sharedEdges: true, artworkAlignment: true, licensesApproved: true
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

describe("template bundle license gate", () => {
  it("rejects assets without verified commercial-use permission", () => {
    const invalid: TemplateBundle = {
      ...previewBundle,
      outer: { ...previewBundle.outer, provenance: { ...previewBundle.outer.provenance, commercialUseAllowed: false } }
    };
    expect(validateTemplateBundle(invalid).some(issue => issue.includes("provenance/license"))).toBe(true);
    expect(isTemplateBundleSelectable(invalid)).toBe(false);
  });
});


describe("standalone product boundary", () => {
  it("does not require machine preflight or per-piece paint-color budgets for standalone template selection", () => {
    const standaloneReady: TemplateBundle = {
      ...previewBundle,
      inner: { ...previewBundle.inner, status: "validated" },
      validation: {
        outerContour: true, innerContours: true, completeCoverage: true, noGaps: true,
        noOverlaps: true, sharedEdges: true, artworkAlignment: true, licensesApproved: true
      },
      status: "validated"
    };
    expect(validateTemplateBundle(standaloneReady)).toEqual([]);
    expect(isTemplateBundleSelectable(standaloneReady)).toBe(true);
  });
});
