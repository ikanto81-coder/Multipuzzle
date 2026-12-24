import type { CutPattern, CutEdge } from "./cutGeometry";

export type KerfCompensationMode = "controller";
export type KerfToolpath = {
  edgeId: string;
  d: string;
  kind: "internal" | "perimeter";
  ownerPieceIds: number[];
  /** Controller applies half-kerf offset; shared internal cuts are emitted once. */
  compensation: { mode: KerfCompensationMode; kerfMm: number; offsetMm: number; side: "none" | "outside" };
};
export type KerfToolpathPlan = {
  status: "controller-compensation";
  kerfMm: number;
  toolpaths: KerfToolpath[];
  issues: string[];
  valid: boolean;
};

const fmt = (n: number) => Number(n.toFixed(4)).toString();

/**
 * Creates one machine-neutral path per canonical edge. Internal seams are never
 * duplicated per piece. The target controller must apply the declared perimeter
 * offset; this function does not perform a geometric polygon offset or emit G-code.
 */
export function createKerfToolpathPlan(pattern: CutPattern, kerfMm: number): KerfToolpathPlan {
  const issues: string[] = [];
  if (!Number.isFinite(kerfMm) || kerfMm <= 0) issues.push("Kerf must be a finite value greater than zero.");
  const toolpaths: KerfToolpath[] = [];
  const ids = new Set<string>();
  for (const edge of pattern.edges) {
    if (ids.has(edge.id)) {
      issues.push(`Duplicate canonical edge ${edge.id}; refusing duplicate toolpath.`);
      continue;
    }
    ids.add(edge.id);
    const owners = [...edge.ownerPieceIds];
    if (owners.length !== 1 && owners.length !== 2) {
      issues.push(`Edge ${edge.id} must belong to one perimeter piece or two neighboring pieces.`);
      continue;
    }
    if (![edge.a.x, edge.a.y, edge.b.x, edge.b.y].every(Number.isFinite)) {
      issues.push(`Edge ${edge.id} has invalid coordinates.`);
      continue;
    }
    const d = edge.control1 && edge.control2
      ? `M ${fmt(edge.a.x)} ${fmt(edge.a.y)} C ${fmt(edge.control1.x)} ${fmt(edge.control1.y)} ${fmt(edge.control2.x)} ${fmt(edge.control2.y)} ${fmt(edge.b.x)} ${fmt(edge.b.y)}`
      : `M ${fmt(edge.a.x)} ${fmt(edge.a.y)} L ${fmt(edge.b.x)} ${fmt(edge.b.y)}`;
    const perimeter = owners.length === 1 || edge.kind === "outer";
    toolpaths.push({
      edgeId: edge.id,
      d,
      kind: perimeter ? "perimeter" : "internal",
      ownerPieceIds: owners,
      compensation: {
        mode: "controller",
        kerfMm: Number.isFinite(kerfMm) && kerfMm > 0 ? kerfMm : 0,
        offsetMm: Number.isFinite(kerfMm) && kerfMm > 0 ? kerfMm / 2 : 0,
        side: perimeter ? "outside" : "none"
      }
    });
  }
  return { status: "controller-compensation", kerfMm, toolpaths, issues, valid: issues.length === 0 };
}
