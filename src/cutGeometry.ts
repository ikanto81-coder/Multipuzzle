import { generatePuzzle } from "./geometry";
import type { MazeTopology } from "./mazeTopology";
export type CutStyle = "grid" | "angular" | "classic" | "organic" | "handcrafted" | "voronoi" | "maze" | "dendrite";
export type EdgeUse = { edgeId: string; reversed: boolean };
export type CutEdge = { id: string; a: { x: number; y: number }; b: { x: number; y: number }; control1?: { x: number; y: number }; control2?: { x: number; y: number }; kind: "outer" | "grid" | "angular" | "tab" | "organic" | "handcrafted" | "voronoi"; ownerPieceIds: number[] };
export type CutPiece = { id: number; row: number; col: number; path: string; edges: EdgeUse[] };
export type CutPattern = { width: number; height: number; rows: number; cols: number; style: CutStyle; pieces: CutPiece[]; edges: CutEdge[]; mazeTopology?: MazeTopology };

const point = (x: number, y: number) => ({ x, y });
const key = (axis: "h" | "v", row: number, col: number) => axis + ":" + row + ":" + col;
const fmt = (n: number) => Number(n.toFixed(3)).toString();

/** Builds a rectangular tessellation whose internal boundary is stored once and shared by both neighbors. */
export function generateCutPattern(style: CutStyle, rows = 6, cols = 8, width = 1000, height = 700, seed = 17): CutPattern {
  const safeRows = Math.max(1, Math.min(40, Math.round(rows)));
  const safeCols = Math.max(1, Math.min(40, Math.round(cols)));
  const dx = width / safeCols, dy = height / safeRows;
  const edges: CutEdge[] = [];
  const edgeMap = new Map<string, CutEdge>();
  const rand = (n: number) => {
    let x = (seed ^ Math.imul(n + 1, 0x45d9f3b)) >>> 0;
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  };
  function getEdge(axis: "h" | "v", row: number, col: number): CutEdge {
    const id = key(axis, row, col);
    const existing = edgeMap.get(id);
    if (existing) return existing;
    const a = axis === "h" ? point(col * dx, row * dy) : point(col * dx, row * dy);
    const b = axis === "h" ? point((col + 1) * dx, row * dy) : point(col * dx, (row + 1) * dy);
    const outer = axis === "h" ? row === 0 || row === safeRows : col === 0 || col === safeCols;
    const edge: CutEdge = { id, a, b, kind: outer ? "outer" : style === "grid" ? "grid" : style === "angular" ? "angular" : style === "handcrafted" ? "handcrafted" : style === "organic" ? "organic" : "tab", ownerPieceIds: [] };
    edges.push(edge); edgeMap.set(id, edge); return edge;
  }
  function edgeCommand(edge: CutEdge, reversed: boolean): string {
    const start = reversed ? edge.b : edge.a;
    const end = reversed ? edge.a : edge.b;
    if (edge.kind === "outer" || edge.kind === "grid") return `L ${fmt(end.x)} ${fmt(end.y)}`;
    const horizontal = edge.id.startsWith("h:");
    const sign = (parseInt(edge.id.split(":")[1], 10) + parseInt(edge.id.split(":")[2], 10)) % 2 === 0 ? 1 : -1;
    const nx = horizontal ? 0 : sign;
    const ny = horizontal ? -sign : 0;
    const length = horizontal ? dx : dy;
    const amplitude = Math.min(length * 0.19, (horizontal ? dy : dx) * 0.22) * (0.82 + rand(edge.id.length + parseInt(edge.id.split(":")[1], 10)) * 0.25);
    if (edge.kind === "angular" || edge.kind === "handcrafted") {
      const p1 = point(start.x + (end.x - start.x) * 0.34 + nx * amplitude, start.y + (end.y - start.y) * 0.34 + ny * amplitude);
      const p2 = point(start.x + (end.x - start.x) * 0.66 + nx * amplitude, start.y + (end.y - start.y) * 0.66 + ny * amplitude);
      return `L ${fmt(p1.x)} ${fmt(p1.y)} L ${fmt(p2.x)} ${fmt(p2.y)} L ${fmt(end.x)} ${fmt(end.y)}`;
    }
    const c1 = point(start.x + (end.x - start.x) * 0.28 + nx * amplitude, start.y + (end.y - start.y) * 0.28 + ny * amplitude);
    const c2 = point(start.x + (end.x - start.x) * 0.72 + nx * amplitude, start.y + (end.y - start.y) * 0.72 + ny * amplitude);
    return `C ${fmt(c1.x)} ${fmt(c1.y)} ${fmt(c2.x)} ${fmt(c2.y)} ${fmt(end.x)} ${fmt(end.y)}`;
  }
  const pieces: CutPiece[] = [];
  for (let row = 0; row < safeRows; row++) for (let col = 0; col < safeCols; col++) {
    const id = row * safeCols + col;
    const sides: { edge: CutEdge; reversed: boolean }[] = [
      { edge: getEdge("h", row, col), reversed: false },
      { edge: getEdge("v", row, col + 1), reversed: false },
      { edge: getEdge("h", row + 1, col), reversed: true },
      { edge: getEdge("v", row, col), reversed: true }
    ];
    sides.forEach(({ edge }) => { if (!edge.ownerPieceIds.includes(id)) edge.ownerPieceIds.push(id); });
    const start = sides[0].edge.a;
    const path = `M ${fmt(start.x)} ${fmt(start.y)} ${sides.map(side => edgeCommand(side.edge, side.reversed)).join(" ")} Z`;
    pieces.push({ id, row, col, path, edges: sides.map(side => ({ edgeId: side.edge.id, reversed: side.reversed })) });
  }
  return { width, height, rows: safeRows, cols: safeCols, style, pieces, edges };
}

export function validateCutPattern(pattern: CutPattern) {
  const issues: string[] = [];
  if (pattern.pieces.length !== pattern.rows * pattern.cols) issues.push("Piece count does not match the grid dimensions.");
  const uses = new Map<string, { pieceId: number; reversed: boolean }[]>();
  for (const piece of pattern.pieces) {
    if (!piece.path.endsWith("Z")) issues.push(`Piece ${piece.id} has an open outline.`);
    for (const use of piece.edges) {
      const list = uses.get(use.edgeId) ?? [];
      list.push({ pieceId: piece.id, reversed: use.reversed }); uses.set(use.edgeId, list);
    }
  }
  const edgeIds = new Set<string>();
  for (const edge of pattern.edges) {
    if (edgeIds.has(edge.id)) issues.push(`Duplicate canonical edge id ${edge.id}.`);
    edgeIds.add(edge.id);
    const owners = uses.get(edge.id) ?? [];
    const expected = edge.kind === "outer" ? 1 : 2;
    if (owners.length !== expected) issues.push(`Edge ${edge.id} is used ${owners.length} times; expected ${expected}.`);
    if (expected === 2 && (owners[0]?.reversed === owners[1]?.reversed || owners[0]?.pieceId === owners[1]?.pieceId)) issues.push(`Shared edge ${edge.id} is not reciprocally oriented.`);
    const actualOwnerIds = owners.map(owner => owner.pieceId).sort((a, b) => a - b);
    const declaredOwnerIds = [...edge.ownerPieceIds].sort((a, b) => a - b);
    if (actualOwnerIds.length !== declaredOwnerIds.length || actualOwnerIds.some((id, index) => id !== declaredOwnerIds[index])) {
      issues.push(`Edge ${edge.id} owner list does not match piece references.`);
    }
    if (edge.ownerPieceIds.length > 2) issues.push(`Edge ${edge.id} is shared by more than two pieces.`);
    for (const p of [edge.a, edge.b, ...(edge.control1 ? [edge.control1] : []), ...(edge.control2 ? [edge.control2] : [])]) {
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) issues.push(`Edge ${edge.id} contains a non-finite coordinate.`);
    }
    if ((edge.control1 && !edge.control2) || (!edge.control1 && edge.control2)) issues.push(`Edge ${edge.id} has an incomplete curve definition.`);
  }
  if (uses.size !== pattern.edges.length) issues.push("One or more piece boundaries reference an unknown edge.");
  for (const edgeId of uses.keys()) if (!edgeIds.has(edgeId)) issues.push(`Piece boundary references unknown edge ${edgeId}.`);
  return { valid: issues.length === 0, issues, pieceCount: pattern.pieces.length, edgeCount: pattern.edges.length };
}


/** Converts Voronoi cells into a canonical graph with shared, gently curved organic seams. */
export function generateVoronoiCutPattern(count = 80, seed = 17, width = 1000, height = 700): CutPattern {
  const geometry = generatePuzzle("voronoi", count, seed, width, height);
  const edges: CutEdge[] = [];
  const edgeMap = new Map<string, CutEdge>();
  const quantize = (n: number) => Number(n.toFixed(2));
  const vertexKey = (p: { x: number; y: number }) => `${quantize(p.x)},${quantize(p.y)}`;
  const edgeKey = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const ka = vertexKey(a), kb = vertexKey(b);
    return ka < kb ? `v:${ka}|${kb}` : `v:${kb}|${ka}`;
  };
  const pieces: CutPiece[] = [];
  for (const cell of geometry.pieces) {
    const uses: EdgeUse[] = [];
    for (let i = 0; i < cell.points.length; i++) {
      const a = cell.points[i], b = cell.points[(i + 1) % cell.points.length];
      const id = edgeKey(a, b);
      let edge = edgeMap.get(id);
      if (!edge) {
        edge = { id, a: { x: quantize(a.x), y: quantize(a.y) }, b: { x: quantize(b.x), y: quantize(b.y) }, kind: "voronoi", ownerPieceIds: [] };
        edgeMap.set(id, edge);
        edges.push(edge);
      }
      if (!edge.ownerPieceIds.includes(cell.id)) edge.ownerPieceIds.push(cell.id);
      const forward = vertexKey(a) === vertexKey(edge.a);
      uses.push({ edgeId: id, reversed: !forward });
    }
    pieces.push({ id: cell.id, row: -1, col: -1, path: "", edges: uses });
  }

  // Only internal seams curve. Their control points live on the canonical edge,
  // so both neighboring pieces render exactly the same curve in opposite directions.
  for (const edge of edges) {
    if (edge.ownerPieceIds.length === 1) {
      edge.kind = "outer";
      continue;
    }
    if (edge.ownerPieceIds.length !== 2) continue;
    const dx = edge.b.x - edge.a.x, dy = edge.b.y - edge.a.y;
    const length = Math.hypot(dx, dy);
    const hash = Array.from(edge.id).reduce((value, char) => Math.imul(value ^ char.charCodeAt(0), 16777619) >>> 0, seed >>> 0);
    const sign = hash % 2 === 0 ? 1 : -1;
    const amplitude = Math.min(length * 0.055, Math.min(width, height) * 0.012) * sign;
    const nx = -dy / (length || 1), ny = dx / (length || 1);
    const clampX = (value: number) => Math.max(0, Math.min(width, value));
    const clampY = (value: number) => Math.max(0, Math.min(height, value));
    edge.control1 = { x: clampX(edge.a.x + dx / 3 + nx * amplitude), y: clampY(edge.a.y + dy / 3 + ny * amplitude) };
    edge.control2 = { x: clampX(edge.a.x + dx * 2 / 3 + nx * amplitude), y: clampY(edge.a.y + dy * 2 / 3 + ny * amplitude) };
    edge.kind = "organic";
  }

  for (const piece of pieces) {
    const firstEdge = edgeMap.get(piece.edges[0].edgeId)!;
    const first = piece.edges[0].reversed ? firstEdge.b : firstEdge.a;
    const commands = piece.edges.map(use => {
      const edge = edgeMap.get(use.edgeId)!;
      const end = use.reversed ? edge.a : edge.b;
      if (edge.kind !== "organic" || !edge.control1 || !edge.control2) return `L ${fmt(end.x)} ${fmt(end.y)}`;
      const c1 = use.reversed ? edge.control2 : edge.control1;
      const c2 = use.reversed ? edge.control1 : edge.control2;
      return `C ${fmt(c1.x)} ${fmt(c1.y)} ${fmt(c2.x)} ${fmt(c2.y)} ${fmt(end.x)} ${fmt(end.y)}`;
    });
    piece.path = `M ${fmt(first.x)} ${fmt(first.y)} ${commands.join(" ")} Z`;
  }
  return { width, height, rows: 1, cols: pieces.length, style: "voronoi", pieces, edges };
}
