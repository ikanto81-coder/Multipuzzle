import { describe, expect, it } from "vitest";
import { generateCutPattern } from "./cutGeometry";
import { createKerfToolpathPlan } from "./kerfCompensation";

describe("canonical kerf toolpaths", () => {
  it("emits every shared edge once and keeps half-kerf compensation metadata", () => {
    const pattern = generateCutPattern("grid", 2, 2, 100, 100);
    const plan = createKerfToolpathPlan(pattern, 0.2);
    expect(plan.valid).toBe(true);
    expect(plan.toolpaths).toHaveLength(pattern.edges.length);
    expect(new Set(plan.toolpaths.map(path => path.edgeId)).size).toBe(pattern.edges.length);
    expect(plan.toolpaths.filter(path => path.kind === "internal")).toHaveLength(4);
    expect(plan.toolpaths.filter(path => path.kind === "internal").every(path => path.compensation.side === "none" && path.compensation.offsetMm === 0.1)).toBe(true);
    expect(plan.toolpaths.filter(path => path.kind === "perimeter").every(path => path.compensation.side === "outside" && path.compensation.offsetMm === 0.1)).toBe(true);
  });

  it("rejects invalid kerf values", () => {
    expect(createKerfToolpathPlan(generateCutPattern("grid", 1, 1), 0).valid).toBe(false);
  });
});
