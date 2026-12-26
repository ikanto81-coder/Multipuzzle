import { describe, expect, it } from "vitest";
import { resolveInnerStyle, validatePuzzleDesignSpec } from "./puzzleDesign";

describe("puzzle design specification", () => {
  it("resolves Amoeba and Coral to the Organic engine with separate profiles", () => {
    expect(resolveInnerStyle("organic-amoeba")).toEqual({ cutStyle: "organic", organicVariant: "amoeba" });
    expect(resolveInnerStyle("organic-coral")).toEqual({ cutStyle: "organic", organicVariant: "coral" });
  });

  it("supports one uniform internal cut style inside any chosen outer silhouette", () => {
    const result = validatePuzzleDesignSpec({
      mode: "uniform-style",
      outerSilhouetteId: "cat.profile-a",
      innerStyle: "dendrite"
    });
    expect(result.valid).toBe(true);
  });

  it("requires actual animal cut pieces for a composite animal design", () => {
    const result = validatePuzzleDesignSpec({
      mode: "animal-figures-and-fill",
      outerSilhouetteId: "forest.scene",
      animalMotifIds: [],
      fillerStyle: "organic-coral"
    });
    expect(result.valid).toBe(false);
    expect(result.issues).toContain("At least one real animal-shaped cut piece must be selected.");
  });

  it("rejects duplicate animal motif ids", () => {
    const result = validatePuzzleDesignSpec({
      mode: "animal-figures-and-fill",
      outerSilhouetteId: "cat.outer",
      animalMotifIds: ["cat-a", "cat-a"],
      fillerStyle: "maze"
    });
    expect(result.valid).toBe(false);
  });
});
