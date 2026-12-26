/** Future combined-app adapter: observational color counting only.
 * No fixed color budget, palette reduction, or geometry intervention is applied.
 */
export type ArtworkPixels = { width: number; height: number; data: ArrayLike<number> };
export type PiecePixelMask = { pieceId: string; mask: ArrayLike<number | boolean> };
export type PieceColorCount = { pieceId: string; distinctColorCount: number; colors: Array<{ hex: string; pixelCount: number }> };
export type ArtworkColorAudit = { pieces: PieceColorCount[]; issues: string[] };

const toHex = (r: number, g: number, b: number) =>
  `#${[r,g,b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2,"0")).join("")}`;

/** Counts exact RGB colors falling inside each piece mask; does not alter artwork. */
export function countColorsByPiece(image: ArtworkPixels, masks: PiecePixelMask[]): ArtworkColorAudit {
  const issues: string[] = [];
  if (!Number.isInteger(image.width) || image.width <= 0 || !Number.isInteger(image.height) || image.height <= 0 ||
      image.data.length < image.width * image.height * 4) {
    return { pieces: [], issues: ["Artwork pixel data dimensions are invalid."] };
  }
  const pieces = masks.map(({pieceId, mask}) => {
    if (mask.length !== image.width * image.height) {
      issues.push(`Piece ${pieceId} mask dimensions do not match the artwork.`);
      return {pieceId, distinctColorCount: 0, colors: []};
    }
    const counts = new Map<string, number>();
    for (let i=0;i<mask.length;i++) {
      if (!mask[i]) continue;
      const offset=i*4, alpha=image.data[offset+3] ?? 255;
      if (alpha===0) continue;
      const key=toHex(image.data[offset],image.data[offset+1],image.data[offset+2]);
      counts.set(key,(counts.get(key) ?? 0)+1);
    }
    const colors=[...counts.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([hex,pixelCount])=>({hex,pixelCount}));
    return {pieceId,distinctColorCount:colors.length,colors};
  });
  return {pieces,issues};
}
