import { describe, expect, it } from "vitest";
import {
  createGeometrySnapshot, createReindeerGeometrySnapshot, geometrySnapshotChecksum,
  parseGeometrySnapshot, serializeGeometrySnapshot, validateGeometrySnapshot
} from "./geometrySnapshot";
import { generateReindeerWildlifePartition } from "./northAmericanWildlife";

describe("versioned geometry snapshots", () => {
  it("creates a deterministic, checksummed snapshot from a fixed generator seed", () => {
    const first = createReindeerGeometrySnapshot(32, 2026);
    const second = createReindeerGeometrySnapshot(32, 2026);
    expect(first).toEqual(second);
    expect(first.schemaVersion).toBe(1);
    expect(first.generator.seed).toBe(2026);
    expect(first.validation.valid).toBe(true);
    expect(validateGeometrySnapshot(first)).toEqual([]);
  });

  it("round-trips without changing geometry or provenance metadata", () => {
    const snapshot = createReindeerGeometrySnapshot(24, 19);
    const restored = parseGeometrySnapshot(serializeGeometrySnapshot(snapshot));
    expect(restored).toEqual(snapshot);
  });

  it("detects geometry tampering through the checksum", () => {
    const snapshot = createReindeerGeometrySnapshot(24, 19);
    const changed = structuredClone(snapshot);
    changed.pieces[0].geometry[0][0][0][0] += 1;
    expect(validateGeometrySnapshot(changed).join(" ")).toContain("checksum");
  });

  it("rejects open rings, duplicate ids and unsupported schema versions", () => {
    const snapshot = createReindeerGeometrySnapshot(24, 19);
    const changed = structuredClone(snapshot);
    changed.schemaVersion = 9 as 1;
    changed.pieces[0].id = changed.pieces[1].id;
    changed.pieces[0].geometry[0][0].pop();
    const { checksum: _checksum, ...payload } = changed;
    changed.checksum = geometrySnapshotChecksum(payload);
    const issues = validateGeometrySnapshot(changed).join(" ");
    expect(issues).toContain("schema version");
    expect(issues).toContain("Duplicate piece id");
    expect(issues).toContain("invalid, open or disconnected geometry");
  });

  it("refuses snapshots that fail geometry or shared-edge validation", () => {
    const partition = generateReindeerWildlifePartition(24, 19);
    const invalid = { ...partition, sharedEdges: { ...partition.sharedEdges, issues: ["missing edge"] } };
    expect(() => createGeometrySnapshot(invalid)).toThrow("Cannot persist invalid geometry snapshot");
  });

  it("rejects malformed JSON and oversized payloads", () => {
    expect(() => parseGeometrySnapshot("{")).toThrow("not valid JSON");
    expect(() => parseGeometrySnapshot(" ".repeat(8 * 1024 * 1024 + 1))).toThrow("8 MB");
  });
});
