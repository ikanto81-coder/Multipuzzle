import {
  generateReindeerWildlifePartition,
  type WildlifePartition,
  type WildlifePiece
} from "./northAmericanWildlife";
import { multiPolygonArea, type MultiPolygon } from "./figuralGeometry";

export const GEOMETRY_SNAPSHOT_SCHEMA_VERSION = 1;
export const MAX_GEOMETRY_SNAPSHOT_BYTES = 8 * 1024 * 1024;

export type GeometrySnapshot = {
  schemaVersion: 1;
  template: { id: string; version: number; width: number; height: number };
  generator: { id: string; version: number; seed: number; requestedPieceCount: number };
  outerSilhouette: MultiPolygon;
  pieces: Array<{ id: string; kind: WildlifePiece["kind"]; label?: string; geometry: MultiPolygon }>;
  validation: { valid: boolean; gapArea: number; overlapArea: number; outsideArea: number; internalEdgeCount: number; boundaryEdgeCount: number };
  checksum: string;
};

function canonical(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  const record = value as Record<string, unknown>;
  return `{${Object.keys(record).sort().map(key => `${JSON.stringify(key)}:${canonical(record[key])}`).join(",")}}`;
}

/** Stable, non-cryptographic corruption check; not an authenticity signature. */
export function geometrySnapshotChecksum(snapshot: Omit<GeometrySnapshot, "checksum">): string {
  const input = canonical(snapshot);
  let hash = 0x811c9dc5;
  for (let index = 0; index < input.length; index++) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function isFiniteGeometry(geometry: unknown): geometry is MultiPolygon {
  if (!Array.isArray(geometry) || geometry.length === 0) return false;
  return geometry.every(polygon =>
    Array.isArray(polygon) && polygon.length > 0 && polygon.every(ring =>
      Array.isArray(ring) && ring.length >= 4 &&
      ring.every(point => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite)) &&
      ring[0][0] === ring[ring.length - 1][0] &&
      ring[0][1] === ring[ring.length - 1][1]
    )
  );
}

export function validateGeometrySnapshot(value: unknown): string[] {
  const issues: string[] = [];
  if (!value || typeof value !== "object" || Array.isArray(value)) return ["Snapshot must be an object."];
  const snapshot = value as Partial<GeometrySnapshot>;
  if (snapshot.schemaVersion !== GEOMETRY_SNAPSHOT_SCHEMA_VERSION) issues.push("Unsupported geometry snapshot schema version.");
  const template = snapshot.template;
  if (!template || !/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/.test(template.id) ||
      !Number.isInteger(template.version) || template.version < 1 ||
      !Number.isFinite(template.width) || template.width <= 0 ||
      !Number.isFinite(template.height) || template.height <= 0) {
    issues.push("Template identity, version and dimensions are invalid.");
  }
  const generator = snapshot.generator;
  if (!generator || typeof generator.id !== "string" || !generator.id.trim() || !Number.isInteger(generator.version) || generator.version < 1 ||
      !Number.isInteger(generator.seed) || !Number.isInteger(generator.requestedPieceCount) ||
      generator.requestedPieceCount < 1 || generator.requestedPieceCount > 400) {
    issues.push("Generator metadata is invalid.");
  }
  if (!Array.isArray(snapshot.pieces) || snapshot.pieces.length === 0 || snapshot.pieces.length > 1000) {
    issues.push("Snapshot must contain between 1 and 1000 pieces.");
  } else {
    const ids = new Set<string>();
    for (const piece of snapshot.pieces) {
      if (!piece || typeof piece.id !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(piece.id)) {
        issues.push("Piece id is invalid.");
        continue;
      }
      if (ids.has(piece.id)) issues.push(`Duplicate piece id: ${piece.id}.`);
      ids.add(piece.id);
      if (piece.kind !== "animal-motif" && piece.kind !== "filler") issues.push(`Piece ${piece.id} has an unsupported kind.`);
      if (!isFiniteGeometry(piece.geometry) || piece.geometry.length !== 1) issues.push(`Piece ${piece.id} has invalid, open or disconnected geometry.`);
    }
  }
  const outerSilhouette = snapshot.outerSilhouette;
  if (!isFiniteGeometry(outerSilhouette)) issues.push("Outer silhouette has invalid or open geometry.");
  if (outerSilhouette && isFiniteGeometry(outerSilhouette) && Array.isArray(snapshot.pieces) && snapshot.pieces.every(piece => Boolean(piece) && isFiniteGeometry(piece.geometry) && piece.geometry.length === 1)) {
    const outerArea = multiPolygonArea(outerSilhouette);
    const piecesArea = snapshot.pieces.reduce((sum, piece) => sum + multiPolygonArea(piece.geometry), 0);
    if (outerArea <= 0 || Math.abs(piecesArea - outerArea) / outerArea > 0.001) {
      issues.push("Stored piece area does not match the stored outer silhouette within tolerance.");
    }
  }
  const validation = snapshot.validation;
  if (!validation || typeof validation.valid !== "boolean" ||
      ![validation.gapArea, validation.overlapArea, validation.outsideArea,
        validation.internalEdgeCount, validation.boundaryEdgeCount].every(Number.isFinite) ||
      validation.gapArea < 0 || validation.overlapArea < 0 || validation.outsideArea < 0 ||
      validation.internalEdgeCount < 0 || validation.boundaryEdgeCount < 0) {
    issues.push("Geometry validation summary is invalid.");
  } else if (validation.valid && (validation.gapArea > 0.001 || validation.overlapArea > 0.001 || validation.outsideArea > 0.001)) {
    issues.push("Snapshot cannot be marked valid while geometric defects remain.");
  }
  if (typeof snapshot.checksum !== "string" || !/^[0-9a-f]{8}$/.test(snapshot.checksum)) {
    issues.push("Snapshot checksum is missing or malformed.");
  } else {
    const { checksum, ...payload } = snapshot as GeometrySnapshot;
    if (geometrySnapshotChecksum(payload) !== checksum) issues.push("Snapshot checksum does not match its contents.");
  }
  return issues;
}

export function createGeometrySnapshot(
  partition: WildlifePartition,
  options: { templateId?: string; templateVersion?: number; seed?: number; requestedPieceCount?: number; width?: number; height?: number } = {}
): GeometrySnapshot {
  const { templateId = "na-mountain.reindeer", templateVersion = 1, seed = 17, requestedPieceCount = 80, width = 1000, height = 700 } = options;
  if (!partition.validation.valid || partition.sharedEdges.issues.length > 0) {
    throw new Error("Cannot persist invalid geometry snapshot: partition coverage or shared-edge validation failed.");
  }
  const payload: Omit<GeometrySnapshot, "checksum"> = {
    schemaVersion: 1,
    template: { id: templateId, version: templateVersion, width, height },
    generator: { id: "north-american-wildlife", version: 1, seed, requestedPieceCount },
    outerSilhouette: partition.outer,
    pieces: partition.pieces.map(piece => ({
      id: piece.id,
      kind: piece.kind,
      ...(piece.label ? { label: piece.label } : {}),
      geometry: piece.geometry
    })),
    validation: {
      valid: partition.validation.valid && partition.sharedEdges.issues.length === 0,
      gapArea: partition.validation.gapArea,
      overlapArea: partition.validation.overlapArea,
      outsideArea: partition.validation.outsideArea,
      internalEdgeCount: partition.sharedEdges.internalEdgeCount,
      boundaryEdgeCount: partition.sharedEdges.boundaryEdgeCount
    }
  };
  const snapshot = { ...payload, checksum: geometrySnapshotChecksum(payload) };
  const issues = validateGeometrySnapshot(snapshot);
  if (issues.length) throw new Error(`Cannot persist invalid geometry snapshot: ${issues.join(" ")}`);
  return snapshot;
}

export function createReindeerGeometrySnapshot(
  requestedPieceCount = 80,
  seed = 17
): GeometrySnapshot {
  const partition = generateReindeerWildlifePartition(requestedPieceCount, seed);
  return createGeometrySnapshot(partition, { requestedPieceCount, seed });
}

export function serializeGeometrySnapshot(snapshot: GeometrySnapshot): string {
  const issues = validateGeometrySnapshot(snapshot);
  if (issues.length) throw new Error(`Cannot serialize invalid geometry snapshot: ${issues.join(" ")}`);
  const serialized = JSON.stringify(snapshot, null, 2);
  if (new TextEncoder().encode(serialized).byteLength > MAX_GEOMETRY_SNAPSHOT_BYTES) {
    throw new Error("Geometry snapshot exceeds the 8 MB storage limit.");
  }
  return serialized;
}

export function parseGeometrySnapshot(serialized: string): GeometrySnapshot {
  if (new TextEncoder().encode(serialized).byteLength > MAX_GEOMETRY_SNAPSHOT_BYTES) {
    throw new Error("Geometry snapshot exceeds the 8 MB storage limit.");
  }
  let parsed: unknown;
  try { parsed = JSON.parse(serialized); }
  catch { throw new Error("Geometry snapshot is not valid JSON."); }
  const issues = validateGeometrySnapshot(parsed);
  if (issues.length) throw new Error(`Invalid geometry snapshot: ${issues.join(" ")}`);
  return parsed as GeometrySnapshot;
}
