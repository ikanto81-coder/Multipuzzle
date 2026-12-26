import { describe, expect, it } from "vitest";
import { animalCategories, fixedTemplates } from "./templateCatalog";
import { innerStyleCatalog } from "./innerStyleCatalog";

describe("fixed animal template catalog", () => {
  it("contains the nine approved animal categories", () => {
    expect(animalCategories).toHaveLength(9);
    expect(animalCategories.map(category => category.id)).toContain("north-american-mountain");
    expect(animalCategories.map(category => category.id)).toContain("insects-underground");
  });

  it("exposes all six fixed inner geometry styles with the approved reference labels", () => {
    expect(innerStyleCatalog.map(style => style.id)).toEqual([
      "organic-amoeba", "organic-coral", "voronoi", "maze", "dendrite", "handcrafted"
    ]);
    expect(innerStyleCatalog.slice(0, 2).every(style => style.status === "Onaylı referans")).toBe(true);
    expect(innerStyleCatalog.slice(2).every(style => style.status === "Geometri motoru hazır")).toBe(true);
  });


  it("provides an original fixed silhouette entry for every animal category", () => {
    const covered = new Set(fixedTemplates.map(template => template.outerCategory));
    expect(animalCategories.every(category => covered.has(category.id))).toBe(true);
    expect(fixedTemplates).toHaveLength(animalCategories.length);
    expect(fixedTemplates.every(template => template.outerSilhouette.endsWith(".svg"))).toBe(true);
    expect(fixedTemplates.every(template => template.validation.outerSilhouette === "asset-created")).toBe(true);
    expect(fixedTemplates.filter(template => template.innerGeometryStatus === "preview-only")).toHaveLength(8);
  });

  it("keeps the reindeer bundle dimensions and artwork options aligned", () => {
    const reindeer = fixedTemplates.find(template => template.id === "na-mountain.reindeer.v1");
    expect(reindeer).toBeDefined();
    expect(reindeer?.dimensions).toEqual({ width: 1000, height: 700, viewBox: "0 0 1000 700" });
    expect(reindeer?.artworkOptions.map(option => option.mode)).toEqual(["thematic-fill", "full-figure"]);
    expect(reindeer?.innerCategory).toBe("north-american-mountain");
    expect(reindeer?.innerGeometryStatus).toBe("preview-only");
  });
});
