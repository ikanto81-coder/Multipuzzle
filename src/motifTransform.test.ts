import { describe, expect, it } from "vitest";
import { transformMotifGeometry } from "./motifTransform";
import type { MultiPolygon } from "./figuralGeometry";

const square: MultiPolygon = [[[[0,0],[10,0],[10,10],[0,10],[0,0]]]];

describe("individual motif transforms", () => {
  it("preserves geometry when the transform is neutral", () => {
    expect(transformMotifGeometry(square, {x:0,y:0,scale:1,rotation:0})).toEqual(square);
  });
  it("moves a motif without changing its area", () => {
    const moved = transformMotifGeometry(square, {x:20,y:-5,scale:1,rotation:0});
    expect(moved[0][0][0]).toEqual([20,-5]);
    expect(moved[0][0][1]).toEqual([30,-5]);
  });
  it("scales and rotates around the motif center while retaining closed rings", () => {
    const transformed = transformMotifGeometry(square, {x:0,y:0,scale:2,rotation:90});
    expect(transformed[0][0][0][0]).toBeCloseTo(15, 10);
    expect(transformed[0][0][0][1]).toBeCloseTo(-5, 10);
    expect(transformed[0][0][0]).toEqual(transformed[0][0][transformed[0][0].length-1]);
  });
});
