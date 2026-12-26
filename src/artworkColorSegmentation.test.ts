import { describe, expect, it } from "vitest";
import { segmentArtworkByPiece } from "./integrations/future-combined/artworkColorSegmentation";

function image(colors: Array<[number, number, number, number]>) {
  return { width: colors.length, height: 1, data: new Uint8ClampedArray(colors.flat()) };
}

describe("three-color artwork segmentation", () => {
  it("reduces each piece independently to no more than three deterministic colors", () => {
    const source = image([
      [255,0,0,255],[240,10,10,255],[0,255,0,255],[10,240,10,255],
      [0,0,255,255],[10,10,240,255],[255,255,0,255],[0,0,0,255]
    ]);
    const mask = new Uint8Array([1,1,1,1,1,1,1,1]);
    const first = segmentArtworkByPiece(source, [{ pieceId:"piece-a", mask }]);
    const second = segmentArtworkByPiece(source, [{ pieceId:"piece-a", mask }]);
    expect(first.valid).toBe(true);
    expect(first.pieces[0].palette.length).toBeLessThanOrEqual(3);
    expect(first).toEqual(second);
    expect(first.pieces[0].pixelIndices.every(index => index >= 0)).toBe(true);
  });

  it("keeps masks independent and leaves pixels outside each piece unassigned", () => {
    const source = image([[255,0,0,255],[0,255,0,255],[0,0,255,255],[255,255,0,255]]);
    const result = segmentArtworkByPiece(source, [
      { pieceId:"left", mask:new Uint8Array([1,1,0,0]) },
      { pieceId:"right", mask:new Uint8Array([0,0,1,1]) }
    ]);
    expect(result.valid).toBe(true);
    expect(result.pieces[0].pixelIndices.slice(0,2).every(index => index >= 0)).toBe(true);
    expect(result.pieces[0].pixelIndices.slice(2)).toEqual([-1,-1]);
    expect(result.pieces[1].pixelIndices.slice(0,2)).toEqual([-1,-1]);
    expect(result.pieces[1].palette).toHaveLength(2);
  });

  it("ignores transparent pixels and reports pieces without visible artwork", () => {
    const source = image([[255,0,0,0],[0,255,0,255]]);
    const result = segmentArtworkByPiece(source, [{ pieceId:"p", mask:new Uint8Array([1,1]) }]);
    expect(result.valid).toBe(true);
    expect(result.pieces[0].sourceColorCount).toBe(1);
    expect(result.pieces[0].pixelIndices).toEqual([-1,0]);
    expect(segmentArtworkByPiece(source, [{ pieceId:"empty", mask:new Uint8Array([1,0]) }]).valid).toBe(false);
  });

  it("rejects invalid dimensions, duplicate ids and mismatched masks", () => {
    const source = image([[0,0,0,255]]);
    expect(segmentArtworkByPiece({ ...source, width:0 }, []).valid).toBe(false);
    expect(segmentArtworkByPiece(source, [
      { pieceId:"p", mask:new Uint8Array([1]) },
      { pieceId:"p", mask:new Uint8Array([1]) }
    ]).issues.join(" ")).toContain("duplicated");
    expect(segmentArtworkByPiece(source, [{ pieceId:"p", mask:new Uint8Array([1,0]) }]).issues.join(" ")).toContain("dimensions");
  });

  it("enforces the product maximum even if callers request an invalid alpha threshold", () => {
    const result = segmentArtworkByPiece(image([[1,2,3,255]]), [{pieceId:"p",mask:new Uint8Array([1])}], 300);
    expect(result.valid).toBe(false);
    expect(result.maximumColors).toBe(3);
  });
});
