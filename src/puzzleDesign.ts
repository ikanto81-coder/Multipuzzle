import type { CutStyle } from "./cutGeometry";
import type { OrganicVariant } from "./independentCutEngines";

export type UniformInnerStyle =
  | "organic-amoeba"
  | "organic-coral"
  | "voronoi"
  | "maze"
  | "dendrite"
  | "handcrafted";

export type UniformPuzzleDesign = {
  mode: "uniform-style";
  outerSilhouetteId: string;
  innerStyle: UniformInnerStyle;
};

export type AnimalCompositePuzzleDesign = {
  mode: "animal-figures-and-fill";
  outerSilhouetteId: string;
  animalMotifIds: string[];
  fillerStyle: UniformInnerStyle;
  /** Explicit per-region overrides; absent entries inherit fillerStyle. */
  regionStyleOverrides?: Record<string, UniformInnerStyle>;
};

export type PuzzleDesignSpec = UniformPuzzleDesign | AnimalCompositePuzzleDesign;

export function resolveInnerStyle(style: UniformInnerStyle): {
  cutStyle: CutStyle;
  organicVariant?: OrganicVariant;
} {
  if (style === "organic-amoeba") return { cutStyle: "organic", organicVariant: "amoeba" };
  if (style === "organic-coral") return { cutStyle: "organic", organicVariant: "coral" };
  return { cutStyle: style };
}

export function validatePuzzleDesignSpec(spec: PuzzleDesignSpec): { valid: boolean; issues: string[] } {
  const issues: string[] = [];
  if (!spec.outerSilhouetteId.trim()) issues.push("An outer silhouette must be selected.");
  if (spec.mode === "animal-figures-and-fill") {
    if (!spec.animalMotifIds.length) issues.push("At least one real animal-shaped cut piece must be selected.");
    if (new Set(spec.animalMotifIds).size !== spec.animalMotifIds.length) {
      issues.push("Animal motif selections must not contain duplicate ids.");
    }
    for (const [regionId, style] of Object.entries(spec.regionStyleOverrides ?? {})) {
      if (!regionId.trim() || !style) issues.push("Every style override needs a region id and a valid style.");
    }
  }
  return { valid: issues.length === 0, issues };
}
