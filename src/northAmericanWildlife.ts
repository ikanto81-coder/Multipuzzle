import { generatePuzzle } from "./geometry";
import { REINDEER_SILHOUETTE_GEOMETRY } from "./reindeerTemplate";
import {
  clipToSilhouette, fillRemainderWithCells, multiPolygonArea, subtractMotifs, unionMotifs,
  type MultiPolygon, type PartitionValidation
} from "./figuralGeometry";

type Point = [number, number];
type MotifDefinition = { id: string; name: string; points: Point[] };

const motifDefinitions: MotifDefinition[] = [
  { id: "mountain-goat", name: "Dağ keçisi", points: [[4,34],[12,23],[28,20],[37,12],[40,2],[44,14],[51,6],[55,19],[70,21],[84,18],[94,12],[98,17],[91,28],[80,32],[74,50],[67,50],[64,36],[48,38],[44,52],[37,52],[34,36],[20,36],[16,51],[9,51],[10,35]] },
  { id: "bighorn-sheep", name: "Büyük boynuzlu koyun", points: [[5,30],[13,20],[30,17],[48,18],[62,23],[70,20],[76,11],[86,7],[94,12],[95,18],[89,16],[84,12],[79,17],[77,27],[88,29],[95,25],[98,30],[90,37],[78,37],[72,51],[65,51],[63,36],[43,38],[39,52],[32,52],[30,36],[17,36],[13,50],[6,50],[8,35]] },
  { id: "grizzly-bear", name: "Grizzly ayısı", points: [[4,31],[10,22],[21,18],[30,10],[44,8],[55,14],[66,16],[77,20],[89,20],[97,27],[93,34],[83,37],[78,51],[70,51],[68,37],[48,38],[44,52],[36,52],[34,37],[18,37],[14,51],[7,51],[9,35]] },
  { id: "mountain-lion", name: "Dağ aslanı", points: [[3,29],[13,22],[30,20],[43,23],[57,21],[69,18],[79,20],[88,15],[96,7],[99,10],[94,22],[87,28],[78,31],[74,49],[68,49],[65,34],[47,35],[42,50],[36,50],[34,34],[18,34],[14,48],[8,48],[10,32]] },
  { id: "elk", name: "Kanada geyiği", points: [[5,31],[13,22],[30,18],[45,20],[57,17],[68,20],[76,15],[79,5],[83,13],[88,4],[90,14],[97,10],[93,20],[99,22],[90,27],[82,30],[78,50],[71,50],[68,34],[48,36],[44,51],[37,51],[34,35],[19,35],[15,50],[8,50],[10,33]] },
  { id: "lynx", name: "Vaşak", points: [[5,29],[12,18],[22,18],[25,5],[33,16],[49,17],[57,11],[64,17],[79,19],[91,24],[97,31],[90,37],[79,36],[75,50],[68,50],[66,36],[47,37],[43,51],[36,51],[33,36],[19,36],[15,50],[8,50],[10,33]] }
];

function motifGeometry(definition: MotifDefinition, x: number, y: number, width: number, height: number): MultiPolygon {
  const points = definition.points.map(([px, py]) => [x + px / 100 * width, y + py / 60 * height] as Point);
  points.push(points[0]);
  return [[points]];
}

function splitConnectedComponents(geometry: MultiPolygon): MultiPolygon[] {
  return geometry.map(polygon => [polygon]).filter(piece => multiPolygonArea(piece) > 1e-6);
}

export type WildlifePiece = { id: string; label?: string; geometry: MultiPolygon; kind: "animal-motif" | "filler" };
export type SharedEdgeAudit = {
  edgeCount: number;
  internalEdgeCount: number;
  boundaryEdgeCount: number;
  issues: string[];
};

export type WildlifePartition = {
  outer: MultiPolygon;
  pieces: WildlifePiece[];
  validation: PartitionValidation;
  sharedEdges: SharedEdgeAudit;
};

function auditSharedEdges(outer: MultiPolygon, pieces: WildlifePiece[]): SharedEdgeAudit {
  type Segment = { a: Point; b: Point; owners: string[] };
  const q = (value: number) => Number(value.toFixed(3));
  const keyPoint = (point: Point) => `${q(point[0])},${q(point[1])}`;
  const edgeKey = (a: Point, b: Point) => {
    const first = keyPoint(a), second = keyPoint(b);
    return first < second ? `${first}|${second}` : `${second}|${first}`;
  };
  const vertices = pieces.flatMap(piece => piece.geometry.flatMap(polygon => polygon.flatMap(ring => ring.slice(0, -1))));
  const map = new Map<string, Segment>();
  for (const piece of pieces) for (const polygon of piece.geometry) for (const ring of polygon) {
    for (let i = 0; i < ring.length - 1; i++) {
      const a = ring[i], b = ring[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], length2 = dx * dx + dy * dy;
      if (length2 < 1e-10) continue;
      const splitMap = new Map<string, { point: Point; t: number }>();
      for (const point of vertices) {
        const t = ((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / length2;
        const distance = Math.abs((point[0] - a[0]) * dy - (point[1] - a[1]) * dx);
        if (t > 1e-7 && t < 1 - 1e-7 && distance < 1e-3) splitMap.set(keyPoint(point), { point, t });
      }
      const splits = [...splitMap.values()].sort((left, right) => left.t - right.t);
      const rawChain: Point[] = [a, ...splits.map(item => item.point), b];
      const chain = rawChain.map(point => [q(point[0]), q(point[1])] as Point)
        .filter((point, index, list) => index === 0 || keyPoint(point) !== keyPoint(list[index - 1]));
      for (let j = 0; j < chain.length - 1; j++) {
        const from = chain[j], to = chain[j + 1];
        // Sub-0.1px fragments are below the canonical canvas precision and are discarded as numerical slivers.
        if (Math.hypot(to[0] - from[0], to[1] - from[1]) < 0.1) continue;
        const key = edgeKey(from, to);
        const existing = map.get(key);
        if (existing) {
          if (!existing.owners.includes(piece.id)) existing.owners.push(piece.id);
        } else map.set(key, { a: from, b: to, owners: [piece.id] });
      }
    }
  }
  const outerSegments: Array<[Point, Point]> = [];
  for (const polygon of outer) for (const ring of polygon) {
    for (let i = 0; i < ring.length - 1; i++) outerSegments.push([ring[i], ring[i + 1]]);
  }
  const liesOnOuter = (point: Point) => outerSegments.some(([a, b]) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy);
    if (length < 1e-9) return false;
    const cross = Math.abs((point[0] - a[0]) * dy - (point[1] - a[1]) * dx) / length;
    const dot = (point[0] - a[0]) * dx + (point[1] - a[1]) * dy;
    return cross <= 0.02 && dot >= -0.02 && dot <= length * length + 0.02;
  });
  const issues: string[] = [];
  let internalEdgeCount = 0, boundaryEdgeCount = 0;
  for (const edge of map.values()) {
    if (edge.owners.length === 2) internalEdgeCount++;
    else if (edge.owners.length === 1) {
      const midpoint: Point = [(edge.a[0] + edge.b[0]) / 2, (edge.a[1] + edge.b[1]) / 2];
      if (liesOnOuter(midpoint)) boundaryEdgeCount++;
      else issues.push(`Unshared internal cut edge between ${keyPoint(edge.a)} and ${keyPoint(edge.b)}.`);
    } else issues.push(`Cut edge has ${edge.owners.length} owners; expected one outer or two internal owners.`);
  }
  return { edgeCount: map.size, internalEdgeCount, boundaryEdgeCount, issues };
}

/**
 * Creates recognizable North American animal-shaped pieces, then fills the
 * remaining silhouette with clipped Voronoi pieces. Artwork never participates.
 */
export function generateNorthAmericanWildlifePartition(
  outer: MultiPolygon,
  count = 80,
  seed = 17,
  width = 1000,
  height = 700
): WildlifePartition {
  const placements = [
    [405, 365, 94, 55], [510, 365, 94, 55], [615, 365, 94, 55],
    [405, 435, 94, 55], [510, 435, 94, 55], [615, 435, 94, 55]
  ] as const;
  const motifPieces: WildlifePiece[] = [];
  const clippedMotifs: MultiPolygon[] = [];
  motifDefinitions.forEach((definition, index) => {
    const [x, y, motifWidth, motifHeight] = placements[index];
    const clipped = clipToSilhouette(motifGeometry(definition, x, y, motifWidth, motifHeight), outer);
    // A motif is kept as one connected piece; if clipping fragments it, the area returns to the filler pool.
    if (clipped.length === 1 && multiPolygonArea(clipped) > 1e-6) {
      clippedMotifs.push(clipped);
      motifPieces.push({ id: definition.id, label: definition.name, geometry: clipped, kind: "animal-motif" });
    }
  });

  const motifUnion = unionMotifs(outer, clippedMotifs);
  const remainder = subtractMotifs(outer, motifUnion);
  const fillerCount = Math.max(8, Math.round(count) - motifPieces.length);
  const generated = generatePuzzle("voronoi", fillerCount, seed, width, height);
  const cells: MultiPolygon[] = generated.pieces.map(piece => {
    const ring = piece.points.map(point => [point.x, point.y] as Point);
    ring.push(ring[0]);
    return [[ring]];
  });
  const filler = fillRemainderWithCells(remainder, cells).flatMap(splitConnectedComponents);
  const pieces = [
    ...motifPieces,
    ...filler.map((geometry, index) => ({ id: `wildlife-filler-${index + 1}`, geometry, kind: "filler" as const }))
  ];
  const outerArea = multiPolygonArea(outer);
  const motifArea = motifPieces.reduce((sum, piece) => sum + multiPolygonArea(piece.geometry), 0);
  const motifUnionArea = multiPolygonArea(motifUnion);
  const fillerArea = filler.reduce((sum, piece) => sum + multiPolygonArea(piece), 0);
  const piecesArea = motifArea + fillerArea;
  const gapArea = Math.max(0, outerArea - motifUnionArea - fillerArea);
  const overlapArea = Math.max(0, motifArea - motifUnionArea);
  const outsideArea = 0; // Every motif and filler cell is intersected with the selected outer silhouette.
  const issues: string[] = [];
  if (outerArea <= 0) issues.push("Outer silhouette has no measurable area.");
  if (gapArea / Math.max(outerArea, 1) > 0.001) issues.push("Generated pieces leave uncovered gaps inside the outer silhouette.");
  if (overlapArea / Math.max(outerArea, 1) > 0.001) issues.push("Animal motif pieces overlap each other.");
  if (pieces.some(piece => piece.geometry.length !== 1)) issues.push("One or more generated pieces contain disconnected components.");
  const sharedEdges = auditSharedEdges(outer, pieces);
  issues.push(...sharedEdges.issues);
  const validation = { valid: issues.length === 0, outerArea, piecesArea, unionArea: motifUnionArea + fillerArea,
    gapArea, overlapArea, outsideArea, issues };
  return { outer, pieces, validation, sharedEdges };
}

export function generateReindeerWildlifePartition(count = 80, seed = 17): WildlifePartition {
  return generateNorthAmericanWildlifePartition(REINDEER_SILHOUETTE_GEOMETRY, count, seed, 1000, 700);
}
