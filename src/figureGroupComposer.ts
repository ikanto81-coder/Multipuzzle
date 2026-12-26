import { generatePuzzle } from "./geometry";
import {
  clipToSilhouette, fillRemainderWithCells, multiPolygonArea, subtractMotifs, unionMotifs,
  svgPathToMultiPolygon, type MultiPolygon
} from "./figuralGeometry";
import { getStandardSilhouette } from "./standardSilhouettes";
import type { FigureGroup } from "./figureGroups";

type Point = [number, number];
export type FigureGroupPiece = { id: string; label: string; geometry: MultiPolygon; kind: "inner-figure" | "filler" };
export type FigureGroupPartition = {
  groupId: string; outer: MultiPolygon; pieces: FigureGroupPiece[];
  validation: { valid: boolean; gapArea: number; overlapArea: number; issues: string[] };
};

function bounds(geometry: MultiPolygon) {
  const points = geometry.flatMap(polygon => polygon.flatMap(ring => ring));
  return {
    minX: Math.min(...points.map(point => point[0])), minY: Math.min(...points.map(point => point[1])),
    maxX: Math.max(...points.map(point => point[0])), maxY: Math.max(...points.map(point => point[1]))
  };
}
function fitToBox(geometry: MultiPolygon, box: { x:number;y:number;width:number;height:number }): MultiPolygon {
  const b = bounds(geometry), w = Math.max(1, b.maxX-b.minX), h = Math.max(1, b.maxY-b.minY);
  const scale = Math.min(box.width/w, box.height/h);
  const dx = box.x + (box.width-w*scale)/2 - b.minX*scale;
  const dy = box.y + (box.height-h*scale)/2 - b.minY*scale;
  return geometry.map(polygon => polygon.map(ring => ring.map(([x,y]) => [x*scale+dx,y*scale+dy] as Point)));
}

/** Creates a fixed motif-and-filler puzzle partition from an admin-authored group. */
export function generateFigureGroupPartition(group: FigureGroup, count = 72, seed = 17): FigureGroupPartition {
  const outerDefinition = getStandardSilhouette(group.outerSilhouetteId);
  if (!outerDefinition) throw new Error("Grup dış silueti katalogda bulunamadı.");
  const outer = svgPathToMultiPolygon(outerDefinition.path, 24);
  const slots = group.innerFigureIds.length <= 4
    ? [
        { x: 300, y: 170, width: 400, height: 150 },
        { x: 245, y: 355, width: 225, height: 190 },
        { x: 530, y: 355, width: 225, height: 190 },
        { x: 365, y: 545, width: 270, height: 100 }
      ]
    : Array.from({ length: group.innerFigureIds.length }, (_, index) => {
        const columns = 3, rows = Math.ceil(group.innerFigureIds.length / columns);
        const width = Math.min(190, 570 / columns), height = Math.min(150, 420 / rows);
        const column = index % columns, row = Math.floor(index / columns);
        return { x: 215 + column * 205, y: 135 + row * (440 / rows), width, height };
      });
  const motifs: FigureGroupPiece[] = [];
  const clippedMotifs: MultiPolygon[] = [];
  group.innerFigureIds.forEach((id, index) => {
    const definition = getStandardSilhouette(id);
    if (!definition) return;
    const source = svgPathToMultiPolygon(definition.path, 24);
    const fitted = fitToBox(source, slots[index]);
    const clipped = clipToSilhouette(fitted, outer);
    if (clipped.length === 1 && multiPolygonArea(clipped) > 1) {
      clippedMotifs.push(clipped);
      motifs.push({ id, label: definition.name, geometry: clipped, kind: "inner-figure" });
    }
  });
  if (motifs.length !== group.innerFigureIds.length) throw new Error("Seçilen iç figürlerin tamamı dış siluete yerleşemedi; grup geometrisini yeniden düzenleyin.");
  const motifUnion = unionMotifs(outer, clippedMotifs);
  const remainder = subtractMotifs(outer, motifUnion);
  const fillerCount = Math.max(8, Math.round(count) - motifs.length);
  const generated = generatePuzzle("voronoi", fillerCount, seed, 1000, 700);
  const cells = generated.pieces.map(piece => {
    const ring = piece.points.map(point => [point.x, point.y] as Point);
    ring.push(ring[0]);
    return [[ring]];
  });
  const filler = fillRemainderWithCells(remainder, cells).flatMap(geometry =>
    geometry.map(polygon => [polygon]).filter(piece => multiPolygonArea(piece) > 1e-6)
  );
  const pieces: FigureGroupPiece[] = [
    ...motifs,
    ...filler.map((geometry, index) => ({ id: `group-filler-${index+1}`, label: "Tamamlayıcı puzzle parçası", geometry, kind: "filler" as const }))
  ];
  const outerArea = multiPolygonArea(outer), motifArea = motifs.reduce((sum, item) => sum + multiPolygonArea(item.geometry), 0);
  const unionArea = multiPolygonArea(motifUnion), fillerArea = filler.reduce((sum, item) => sum + multiPolygonArea(item), 0);
  const overlapArea = Math.max(0, motifArea-unionArea);
  const gapArea = Math.max(0, outerArea-unionArea-fillerArea);
  const issues: string[] = [];
  if (!motifs.length) issues.push("Dış siluet içine yerleşebilen bir iç figür bulunamadı.");
  if (overlapArea / Math.max(outerArea,1) > 0.001) issues.push("İç figürler arasında çakışma var.");
  if (gapArea / Math.max(outerArea,1) > 0.005) issues.push("Puzzle alanında tamamlanmamış boşluk var.");
  return { groupId: group.id, outer, pieces, validation: { valid: issues.length===0, gapArea, overlapArea, issues } };
}
