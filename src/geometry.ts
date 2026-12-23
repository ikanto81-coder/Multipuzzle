export type PuzzleStyle = "organic" | "maze" | "dendrite" | "handcrafted" | "voronoi" | "figural";
export type Point = { x: number; y: number };
export type Piece = { id: number; points: Point[]; path: string; area: number };
export type PuzzleGeometry = { width: number; height: number; pieces: Piece[]; style: PuzzleStyle; seed: number };

function randomFrom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function clipHalfPlane(poly: Point[], nx: number, ny: number, limit: number): Point[] {
  const result: Point[] = [];
  if (!poly.length) return result;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const da = a.x * nx + a.y * ny - limit;
    const db = b.x * nx + b.y * ny - limit;
    const insideA = da <= 1e-7, insideB = db <= 1e-7;
    if (insideA) result.push(a);
    if (insideA !== insideB) {
      const t = da / (da - db);
      result.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  return result;
}

function polygonArea(points: Point[]) {
  return Math.abs(points.reduce((sum, p, i) => {
    const q = points[(i + 1) % points.length];
    return sum + p.x * q.y - q.x * p.y;
  }, 0)) / 2;
}

function toPath(points: Point[]) {
  if (points.length < 3) return "";
  return points.map((p, i) => `${i ? "L" : "M"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ") + " Z";
}

function createSeeds(count: number, width: number, height: number, style: PuzzleStyle, random: () => number): Point[] {
  const cols = Math.ceil(Math.sqrt(count * width / height));
  const rows = Math.ceil(count / cols);
  const points: Point[] = [];
  for (let i = 0; i < count; i++) {
    const col = i % cols, row = Math.floor(i / cols);
    const cellW = width / cols, cellH = height / rows;
    let x = (col + 0.5) * cellW;
    let y = (row + 0.5) * cellH;
    const strength = style === "voronoi" ? 0.28 : style === "maze" ? 0.12 : style === "dendrite" ? 0.42 : style === "handcrafted" ? 0.48 : 0.36;
    if (style === "dendrite") {
      const angle = random() * Math.PI * 2;
      const radius = Math.sqrt(random()) * Math.min(width, height) * 0.16;
      x += Math.cos(angle) * radius;
      y += Math.sin(angle) * radius;
    } else {
      x += (random() - 0.5) * cellW * strength;
      y += (random() - 0.5) * cellH * strength;
    }
    points.push({ x: Math.max(1, Math.min(width - 1, x)), y: Math.max(1, Math.min(height - 1, y)) });
  }
  return points;
}

/** Deterministic Voronoi-style partition using convex half-plane clipping. */
export function generatePuzzle(style: PuzzleStyle, count = 80, seed = 17, width = 1000, height = 700): PuzzleGeometry {
  const safeCount = Math.max(4, Math.min(400, Math.round(count)));
  const random = randomFrom(seed);
  const seeds = createSeeds(safeCount, width, height, style, random);
  const pieces: Piece[] = [];
  for (let i = 0; i < seeds.length; i++) {
    let polygon: Point[] = [{ x: 0, y: 0 }, { x: width, y: 0 }, { x: width, y: height }, { x: 0, y: height }];
    const a = seeds[i];
    for (let j = 0; j < seeds.length && polygon.length; j++) {
      if (i === j) continue;
      const b = seeds[j];
      const nx = b.x - a.x, ny = b.y - a.y;
      const limit = (b.x * b.x + b.y * b.y - a.x * a.x - a.y * a.y) / 2;
      polygon = clipHalfPlane(polygon, nx, ny, limit);
    }
    const area = polygonArea(polygon);
    if (polygon.length >= 3 && area > 1) pieces.push({ id: i, points: polygon, path: toPath(polygon), area });
  }
  return { width, height, pieces, style, seed };
}

export function validateGeometry(geometry: PuzzleGeometry) {
  const issues: string[] = [];
  if (!geometry.pieces.length) issues.push("No pieces were generated.");
  geometry.pieces.forEach(piece => {
    if (piece.points.length < 3 || !piece.path.endsWith("Z")) issues.push(`Piece ${piece.id} has an invalid closed outline.`);
    if (!(piece.area > 0)) issues.push(`Piece ${piece.id} has zero area.`);
  });
  const area = geometry.pieces.reduce((sum, piece) => sum + piece.area, 0);
  const boardArea = geometry.width * geometry.height;
  if (Math.abs(area - boardArea) / boardArea > 0.002) issues.push("Partition coverage differs from the board area by more than 0.2%.");
  return { valid: issues.length === 0, issues, coverage: area / boardArea };
}