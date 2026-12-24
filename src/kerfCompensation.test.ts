import { describe, expect, it } from "vitest";
import { generateCutPattern } from "./cutGeometry";
import { createKerfToolpathPlan } from "./kerfCompensation";

describe("canonical geometric kerf toolpaths", () => {
  it("emits shared internal edges once and offsets the rectangular perimeter", () => {
    const pattern = generateCutPattern("grid", 2, 2, 100, 100);
    const plan = createKerfToolpathPlan(pattern, 0.2);
    expect(plan.valid).toBe(true);
    expect(plan.status).toBe("geometric-offset");
    const edgePaths = plan.toolpaths.filter(item => item.kind !== "join");
    expect(edgePaths).toHaveLength(pattern.edges.length);
    expect(new Set(edgePaths.map(item => item.edgeId)).size).toBe(pattern.edges.length);
    expect(edgePaths.filter(item => item.kind === "internal")).toHaveLength(4);
    expect(edgePaths.filter(item => item.kind === "internal").every(item => item.compensation.offsetMm === 0)).toBe(true);
    expect(edgePaths.filter(item => item.kind === "perimeter")).toHaveLength(8);
    expect(plan.toolpaths.filter(item => item.kind === "join")).toHaveLength(8);
    expect(edgePaths.filter(item => item.kind === "perimeter").every(item => item.compensation.offsetMm === 0.1)).toBe(true);
    expect(edgePaths.some(item => item.d.includes("-0.1"))).toBe(true);
  });

  it("rejects invalid kerf values", () => {
    expect(createKerfToolpathPlan(generateCutPattern("grid", 1, 1), 0).valid).toBe(false);
  });

  it("fails closed for unsupported curved perimeter contours", () => {
    const pattern = generateCutPattern("grid", 1, 1, 100, 100);
    const edge = pattern.edges.find(item => item.kind === "outer")!;
    edge.control1 = { x: 10, y: 0 };
    edge.control2 = { x: 20, y: 0 };
    const plan = createKerfToolpathPlan(pattern, 0.2);
    expect(plan.valid).toBe(false);
    expect(plan.issues.some(issue => issue.includes("curved"))).toBe(true);
  });
});
