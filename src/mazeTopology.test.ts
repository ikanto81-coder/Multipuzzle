import { describe, expect, it } from "vitest";
import { generateMazeTopology, mazePassagePaths } from "./mazeTopology";

describe("corridor maze topology", () => {
  it("creates a connected spanning tree with deliberate dead ends and walls", () => {
    const maze = generateMazeTopology(8, 6, 123);
    expect(maze.passages).toHaveLength(48 - 1);
    expect(maze.walls.length).toBeGreaterThan(0);
    const reached = new Set([maze.entrance]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const edge of maze.passages) {
        if (reached.has(edge.from) && !reached.has(edge.to)) { reached.add(edge.to); changed = true; }
        if (reached.has(edge.to) && !reached.has(edge.from)) { reached.add(edge.from); changed = true; }
      }
    }
    expect(reached.size).toBe(48);
    expect(maze.exit).toBe(47);
  });

  it("maps every connected passage to a visible board-space segment", () => {
    const maze = generateMazeTopology(8, 6, 123);
    const paths = mazePassagePaths(maze, 1000, 700);
    expect(paths).toHaveLength(47);
    expect(paths.every(path => /^M [\\d.-]+ [\\d.-]+ L [\\d.-]+ [\\d.-]+$/.test(path))).toBe(true);
    expect(paths).toContain("M 62.5 58.333 L 187.5 58.333");
  });

  it("is deterministic for the same seed", () => {
    expect(generateMazeTopology(5, 5, 9)).toEqual(generateMazeTopology(5, 5, 9));
  });
});
