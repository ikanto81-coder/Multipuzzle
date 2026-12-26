import { generateCutPattern, generateVoronoiCutPattern, validateCutPattern, type CutPattern, type CutStyle } from "./cutGeometry";
import { generateIndependentCutPattern, validateIndependentCutPattern, type OrganicVariant } from "./independentCutEngines";

export type StyleValidation = ReturnType<typeof validateCutPattern> | ReturnType<typeof validateIndependentCutPattern>;

/** One explicit adapter entry point; styles are routed to their actual geometry family. */
export function generateStyleCutPattern(style: CutStyle, count: number, seed: number, width = 1000, height = 700, organicVariant: OrganicVariant = "amoeba"): CutPattern {
  const safeCount = Math.max(4, Math.min(400, Math.round(count)));
  if (style === "voronoi") return generateVoronoiCutPattern(safeCount, seed, width, height);
  if (style === "organic" || style === "maze" || style === "dendrite" || style === "handcrafted") {
    return generateIndependentCutPattern(style, safeCount, seed, width, height, organicVariant);
  }
  const cols = Math.max(2, Math.ceil(Math.sqrt(safeCount * width / height)));
  const rows = Math.max(2, Math.ceil(safeCount / cols));
  return generateCutPattern(style, rows, cols, width, height, seed);
}

export function validateStyleCutPattern(pattern: CutPattern): StyleValidation {
  if (pattern.style === "organic" || pattern.style === "maze" || pattern.style === "dendrite" || pattern.style === "handcrafted") {
    return validateIndependentCutPattern(pattern);
  }
  return validateCutPattern(pattern);
}
