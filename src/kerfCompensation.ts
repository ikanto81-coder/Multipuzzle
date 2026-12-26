import type { CutPattern } from "./cutGeometry";

export type KerfCompensationMode = "geometric";
export type KerfToolpath = {
  edgeId: string;
  d: string;
  kind: "internal" | "perimeter" | "join";
  ownerPieceIds: number[];
  compensation: { mode: KerfCompensationMode; kerfMm: number; offsetMm: number; side: "none" | "outside" };
};
export type KerfToolpathPlan = {
  status: "geometric-offset";
  kerfMm: number;
  toolpaths: KerfToolpath[];
  issues: string[];
  valid: boolean;
};

const fmt = (n: number) => Number(n.toFixed(4)).toString();
const key = (x: number, y: number) => `${fmt(x)},${fmt(y)}`;
const path = (a: {x:number;y:number}, b: {x:number;y:number}) =>
  `M ${fmt(a.x)} ${fmt(a.y)} L ${fmt(b.x)} ${fmt(b.y)}`;

/**
 * Geometrically offsets straight rectangular-board perimeter edges by half kerf.
 * Shared internal edges remain on their canonical design centerline and are emitted once.
 * Unsupported curved/non-board perimeter contours fail closed instead of silently
 * exporting a path with controller-only compensation.
 */
export function createKerfToolpathPlan(pattern: CutPattern, kerfMm: number): KerfToolpathPlan {
  const issues: string[] = [];
  if (!Number.isFinite(kerfMm) || kerfMm <= 0) issues.push("Kerf must be a finite value greater than zero.");
  const half = Number.isFinite(kerfMm) && kerfMm > 0 ? kerfMm / 2 : 0;
  const toolpaths: KerfToolpath[] = [];
  const ids = new Set<string>();
  const joins = new Map<string, { original:{x:number;y:number}; shifted:{x:number;y:number}[]; owners:number[] }>();
  for (const edge of pattern.edges) {
    if (ids.has(edge.id)) { issues.push(`Duplicate canonical edge ${edge.id}; refusing duplicate toolpath.`); continue; }
    ids.add(edge.id);
    const owners = [...edge.ownerPieceIds];
    if (owners.length !== 1 && owners.length !== 2) {
      issues.push(`Edge ${edge.id} must belong to one perimeter piece or two neighboring pieces.`); continue;
    }
    if (![edge.a.x,edge.a.y,edge.b.x,edge.b.y].every(Number.isFinite)) {
      issues.push(`Edge ${edge.id} has invalid coordinates.`); continue;
    }
    const perimeter = owners.length === 1 || edge.kind === "outer";
    if (!perimeter) {
      toolpaths.push({edgeId:edge.id,d:path(edge.a,edge.b),kind:"internal",ownerPieceIds:owners,
        compensation:{mode:"geometric",kerfMm:Math.max(0,kerfMm),offsetMm:0,side:"none"}});
      continue;
    }
    if (edge.control1 || edge.control2) {
      issues.push(`Perimeter edge ${edge.id} is curved; geometric offset is not yet supported for this contour.`);
      continue;
    }
    const eps=1e-5;
    let nx=0,ny=0;
    if (Math.abs(edge.a.x-edge.b.x)<eps && Math.abs(edge.a.x)<eps) nx=-1;
    else if (Math.abs(edge.a.x-edge.b.x)<eps && Math.abs(edge.a.x-pattern.width)<eps) nx=1;
    else if (Math.abs(edge.a.y-edge.b.y)<eps && Math.abs(edge.a.y)<eps) ny=-1;
    else if (Math.abs(edge.a.y-edge.b.y)<eps && Math.abs(edge.a.y-pattern.height)<eps) ny=1;
    else { issues.push(`Perimeter edge ${edge.id} is not on a supported rectangular board boundary.`); continue; }
    const a={x:edge.a.x+nx*half,y:edge.a.y+ny*half};
    const b={x:edge.b.x+nx*half,y:edge.b.y+ny*half};
    toolpaths.push({edgeId:edge.id,d:path(a,b),kind:"perimeter",ownerPieceIds:owners,
      compensation:{mode:"geometric",kerfMm:Math.max(0,kerfMm),offsetMm:half,side:"outside"}});
    for(const [original,shifted] of [[edge.a,a],[edge.b,b]] as const){
      const k=key(original.x,original.y),entry=joins.get(k)??{original,shifted:[],owners};
      entry.shifted.push(shifted);entry.owners=[...new Set([...entry.owners,...owners])];joins.set(k,entry);
    }
  }
  let joinIndex=0;
  for(const [vertex,entry] of joins){
    if(entry.shifted.length!==2){
      issues.push(`Perimeter vertex ${vertex} has ${entry.shifted.length} offset edges; expected two for a closed contour.`);
      continue;
    }
    const [a,b]=entry.shifted;
    if(Math.hypot(a.x-b.x,a.y-b.y)>1e-7){
      toolpaths.push({edgeId:`kerf-join:${joinIndex++}:${vertex}`,d:path(a,b),kind:"join",ownerPieceIds:entry.owners,
        compensation:{mode:"geometric",kerfMm:Math.max(0,kerfMm),offsetMm:0,side:"outside"}});
    }
  }
  return {status:"geometric-offset",kerfMm,toolpaths,issues,valid:issues.length===0};
}
