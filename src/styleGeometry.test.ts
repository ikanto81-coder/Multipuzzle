import { describe, expect, it } from "vitest";
import { generateStyleCellGeometry } from "./styleGeometry";

describe("style cell geometry for boolean clipping", () => {
  it.each(["organic-amoeba", "organic-coral", "maze", "dendrite", "voronoi", "handcrafted"] as const)(
    "returns closed polygon cells for %s",
    style => {
      const cells = generateStyleCellGeometry(style, 40, 19, 100, 100);
      expect(cells.length).toBeGreaterThan(0);
      for (const cell of cells) {
        expect(cell).toHaveLength(1);
        expect(cell[0][0].length).toBeGreaterThanOrEqual(4);
        expect(cell[0][0][0]).toEqual(cell[0][0].at(-1));
      }
    }
  );
});
