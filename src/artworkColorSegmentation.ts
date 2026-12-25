export type ArtworkPixels = {
  width: number;
  height: number;
  data: ArrayLike<number>;
};
export type PiecePixelMask = { pieceId: string; mask: ArrayLike<number | boolean> };
export type SegmentedPiecePalette = {
  pieceId: string;
  sourceColorCount: number;
  palette: Array<{ hex: string; rgb: [number, number, number]; pixelCount: number }>;
  /** -1 means transparent or outside this piece; other values index palette. */
  pixelIndices: number[];
};
export type ArtworkSegmentationResult = {
  valid: boolean;
  maximumColors: 3;
  pieces: SegmentedPiecePalette[];
  issues: string[];
};

type ColorPoint = { r: number; g: number; b: number; count: number };
type ColorBox = ColorPoint[];

const hex = (r: number, g: number, b: number) =>
  `#${[r, g, b].map(value => Math.round(value).toString(16).padStart(2, "0")).join("")}`;

function channelRange(colors: ColorBox, channel: "r" | "g" | "b"): number {
  const values = colors.map(color => color[channel]);
  return Math.max(...values) - Math.min(...values);
}

function splitColorBox(box: ColorBox): [ColorBox, ColorBox] | null {
  if (box.length < 2) return null;
  const channels = (["r", "g", "b"] as const).map(channel => ({ channel, range: channelRange(box, channel) }));
  channels.sort((a, b) => b.range - a.range || ["r", "g", "b"].indexOf(a.channel) - ["r", "g", "b"].indexOf(b.channel));
  const channel = channels[0].channel;
  const sorted = [...box].sort((a, b) => a[channel] - b[channel] || a.r - b.r || a.g - b.g || a.b - b.b);
  const total = sorted.reduce((sum, color) => sum + color.count, 0);
  let cumulative = 0, splitAt = 1;
  for (let index = 0; index < sorted.length - 1; index++) {
    cumulative += sorted[index].count;
    splitAt = index + 1;
    if (cumulative >= total / 2) break;
  }
  return [sorted.slice(0, splitAt), sorted.slice(splitAt)];
}

function averageColor(box: ColorBox) {
  const count = box.reduce((sum, color) => sum + color.count, 0);
  const channel = (key: "r" | "g" | "b") =>
    Math.round(box.reduce((sum, color) => sum + color[key] * color.count, 0) / count);
  return { rgb: [channel("r"), channel("g"), channel("b")] as [number, number, number], pixelCount: count };
}

/**
 * Reduce artwork independently inside each finalized piece mask to at most
 * three deterministic paint colors. Geometry and piece boundaries are untouched.
 */
export function segmentArtworkByPiece(
  image: ArtworkPixels,
  masks: PiecePixelMask[],
  alphaThreshold = 128
): ArtworkSegmentationResult {
  const issues: string[] = [];
  const pixelCount = image.width * image.height;
  if (!Number.isInteger(image.width) || !Number.isInteger(image.height) ||
      image.width < 1 || image.height < 1 || pixelCount > 40_000_000 ||
      image.data.length !== pixelCount * 4) {
    return { valid: false, maximumColors: 3, pieces: [], issues: ["Artwork pixel dimensions or RGBA buffer are invalid."] };
  }
  if (!Number.isInteger(alphaThreshold) || alphaThreshold < 0 || alphaThreshold > 255) {
    return { valid: false, maximumColors: 3, pieces: [], issues: ["Alpha threshold must be an integer from 0 to 255."] };
  }
  const ids = new Set<string>();
  const pieces: SegmentedPiecePalette[] = [];
  for (const item of masks) {
    if (!item.pieceId.trim() || ids.has(item.pieceId)) {
      issues.push(`Piece mask id is empty or duplicated: ${item.pieceId}.`);
      continue;
    }
    ids.add(item.pieceId);
    if (item.mask.length !== pixelCount) {
      issues.push(`Piece ${item.pieceId} mask dimensions do not match the artwork.`);
      continue;
    }
    const counts = new Map<string, ColorPoint>();
    for (let index = 0; index < pixelCount; index++) {
      if (!item.mask[index]) continue;
      const offset = index * 4;
      const r = Number(image.data[offset]), g = Number(image.data[offset + 1]), b = Number(image.data[offset + 2]), alpha = Number(image.data[offset + 3]);
      if (![r, g, b, alpha].every(value => Number.isInteger(value) && value >= 0 && value <= 255)) {
        issues.push(`Piece ${item.pieceId} contains invalid pixel data.`);
        break;
      }
      if (alpha < alphaThreshold) continue;
      const key = `${r},${g},${b}`;
      const existing = counts.get(key);
      if (existing) existing.count++;
      else counts.set(key, { r, g, b, count: 1 });
    }
    const sourceColors = [...counts.values()];
    if (!sourceColors.length) {
      issues.push(`Piece ${item.pieceId} contains no visible artwork pixels.`);
      continue;
    }
    const boxes: ColorBox[] = [sourceColors];
    while (boxes.length < 3) {
      const candidates = boxes.map((box, index) => ({
        index,
        score: Math.max(channelRange(box, "r"), channelRange(box, "g"), channelRange(box, "b")) *
          box.reduce((sum, color) => sum + color.count, 0)
      })).filter(candidate => candidate.score > 0);
      if (!candidates.length) break;
      candidates.sort((a, b) => b.score - a.score || a.index - b.index);
      const selected = candidates[0].index;
      const split = splitColorBox(boxes[selected]);
      if (!split) break;
      boxes.splice(selected, 1, split[0], split[1]);
    }
    const palette = boxes.map(box => ({ ...averageColor(box), hex: "" }))
      .map(color => ({ ...color, hex: hex(...color.rgb) }))
      .sort((a, b) => a.hex.localeCompare(b.hex));
    const pixelIndices = Array<number>(pixelCount).fill(-1);
    const assignedCounts = Array<number>(palette.length).fill(0);
    for (let index = 0; index < pixelCount; index++) {
      if (!item.mask[index]) continue;
      const offset = index * 4;
      if (Number(image.data[offset + 3]) < alphaThreshold) continue;
      let nearest = 0, nearestDistance = Infinity;
      for (let paletteIndex = 0; paletteIndex < palette.length; paletteIndex++) {
        const color = palette[paletteIndex].rgb;
        const distance = (Number(image.data[offset]) - color[0]) ** 2 +
          (Number(image.data[offset + 1]) - color[1]) ** 2 +
          (Number(image.data[offset + 2]) - color[2]) ** 2;
        if (distance < nearestDistance) { nearestDistance = distance; nearest = paletteIndex; }
      }
      pixelIndices[index] = nearest;
      assignedCounts[nearest]++;
    }
    pieces.push({
      pieceId: item.pieceId,
      sourceColorCount: sourceColors.length,
      palette: palette.map((color, index) => ({ ...color, pixelCount: assignedCounts[index] })),
      pixelIndices
    });
  }
  return { valid: issues.length === 0 && pieces.length === masks.length, maximumColors: 3, pieces, issues };
}
