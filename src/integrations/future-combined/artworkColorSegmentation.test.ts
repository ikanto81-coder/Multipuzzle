import { describe, expect, it } from "vitest";
import { countColorsByPiece } from "./artworkColorSegmentation";

const image = (pixels: Array<[number,number,number,number]>) =>
  ({width:pixels.length,height:1,data:new Uint8ClampedArray(pixels.flat())});

describe("observational per-piece color count", () => {
  it("counts distinct colors without reducing or limiting the palette", () => {
    const source=image([[255,0,0,255],[0,255,0,255],[0,0,255,255],[255,255,0,255]]);
    const result=countColorsByPiece(source,[{pieceId:"p1",mask:new Uint8Array([1,1,1,1])}]);
    expect(result.issues).toEqual([]);
    expect(result.pieces[0].distinctColorCount).toBe(4);
    expect(result.pieces[0].colors).toHaveLength(4);
  });
  it("counts colors independently for each piece mask", () => {
    const source=image([[255,0,0,255],[0,255,0,255],[0,0,255,255]]);
    const result=countColorsByPiece(source,[
      {pieceId:"left",mask:new Uint8Array([1,1,0])},
      {pieceId:"right",mask:new Uint8Array([0,0,1])}
    ]);
    expect(result.pieces.map(piece=>piece.distinctColorCount)).toEqual([2,1]);
  });
  it("reports invalid dimensions and mismatched masks", () => {
    expect(countColorsByPiece({width:0,height:1,data:[]},[]).issues.length).toBeGreaterThan(0);
    const result=countColorsByPiece(image([[0,0,0,255]]),[{pieceId:"p",mask:new Uint8Array([1,0])}]);
    expect(result.issues.join(" ")).toContain("mask dimensions");
  });
});
