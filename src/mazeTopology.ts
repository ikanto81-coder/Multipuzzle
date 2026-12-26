import type { Point } from "./geometry";

export type MazePassage = { from: number; to: number };
export type MazeTopology = {
  columns: number;
  rows: number;
  passages: MazePassage[];
  walls: MazePassage[];
  entrance: number;
  exit: number;
};

/** Deterministic randomized depth-first maze: a connected spanning tree with no cycles. */
export function generateMazeTopology(columns: number, rows: number, seed = 17): MazeTopology {
  const cols = Math.max(2, Math.min(80, Math.round(columns)));
  const rowCount = Math.max(2, Math.min(80, Math.round(rows)));
  let state = seed >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const total = cols * rowCount;
  const visited = new Uint8Array(total);
  const passages: MazePassage[] = [];
  const stack = [0];
  visited[0] = 1;
  while (stack.length) {
    const current = stack[stack.length - 1];
    const x = current % cols, y = Math.floor(current / cols);
    const candidates: number[] = [];
    if (x > 0 && !visited[current - 1]) candidates.push(current - 1);
    if (x + 1 < cols && !visited[current + 1]) candidates.push(current + 1);
    if (y > 0 && !visited[current - cols]) candidates.push(current - cols);
    if (y + 1 < rowCount && !visited[current + cols]) candidates.push(current + cols);
    if (!candidates.length) { stack.pop(); continue; }
    const next = candidates[Math.floor(random() * candidates.length)];
    visited[next] = 1;
    passages.push({ from: current, to: next });
    stack.push(next);
  }
  const passageKeys = new Set(passages.map(edge => edge.from < edge.to ? `${edge.from}:${edge.to}` : `${edge.to}:${edge.from}`));
  const walls: MazePassage[] = [];
  for (let cell = 0; cell < total; cell++) {
    const x = cell % cols, y = Math.floor(cell / cols);
    for (const next of [x + 1 < cols ? cell + 1 : -1, y + 1 < rowCount ? cell + cols : -1]) {
      if (next < 0) continue;
      const key = cell < next ? `${cell}:${next}` : `${next}:${cell}`;
      if (!passageKeys.has(key)) walls.push({ from: cell, to: next });
    }
  }
  return { columns: cols, rows: rowCount, passages, walls, entrance: 0, exit: total - 1 };
}

/** Maps a maze cell center into board coordinates for rendering or route overlays. */
export function mazeCellCenter(cell: number, topology: MazeTopology, width: number, height: number): Point {
  return {
    x: ((cell % topology.columns) + 0.5) * width / topology.columns,
    y: (Math.floor(cell / topology.columns) + 0.5) * height / topology.rows
  };
}


/** Returns independent centerline segments for the connected maze corridors. */
export function mazePassagePaths(topology: MazeTopology, width: number, height: number): string[] {
  return topology.passages.map(({ from, to }) => {
    const a = mazeCellCenter(from, topology, width, height);
    const b = mazeCellCenter(to, topology, width, height);
    return `M ${Number(a.x.toFixed(3))} ${Number(a.y.toFixed(3))} L ${Number(b.x.toFixed(3))} ${Number(b.y.toFixed(3))}`;
  });
}
