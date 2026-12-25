export type BundleArtworkMode = "thematic-fill" | "full-figure";
export type BundleStatus = "draft" | "preview-only" | "validated";
export type AssetProvenance = { sourceUrl: string; licenseId: string; licenseUrl?: string; commercialUseAllowed: boolean };
export type GeometryProvenance = { kind: "generated" | "curated"; generatorId?: string; sourceUrl?: string; licenseId?: string; commercialUseAllowed?: boolean };

export type TemplateBundle = {
  id: string;
  version: number;
  name: string;
  dimensions: { width: number; height: number; viewBox: string };
  outer: { category: string; assetPath: string; closedContour: boolean; provenance: AssetProvenance };
  inner: { category: string; geometryPath?: string; pieceCount: number; status: BundleStatus; provenance: GeometryProvenance };
  artworkOptions: Array<{
    id: string;
    mode: BundleArtworkMode;
    assetPath: string;
    width: number;
    height: number;
    provenance: AssetProvenance;
  }>;
  validation: {
    outerContour: boolean;
    innerContours: boolean;
    completeCoverage: boolean;
    noGaps: boolean;
    noOverlaps: boolean;
    sharedEdges: boolean;
    artworkAlignment: boolean;
    manufacturingPreflight: boolean;
    paintColorBudget: boolean;
    licensesApproved: boolean;
  };
  status: BundleStatus;
};

const idPattern = /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/;

function isApprovedProvenance(provenance: AssetProvenance): boolean {
  try {
    return new URL(provenance.sourceUrl).protocol === "https:" &&
      Boolean(provenance.licenseId.trim()) &&
      provenance.commercialUseAllowed === true &&
      (provenance.licenseId !== "custom" || Boolean(provenance.licenseUrl && new URL(provenance.licenseUrl).protocol === "https:"));
  } catch { return false; }
}

export function validateTemplateBundle(bundle: TemplateBundle): string[] {
  const issues: string[] = [];
  if (!idPattern.test(bundle.id)) issues.push("Bundle id must be a stable lowercase identifier.");
  if (!Number.isInteger(bundle.version) || bundle.version < 1) issues.push("Bundle version must be a positive integer.");
  if (!bundle.name.trim()) issues.push("Bundle name is required.");
  const { width, height, viewBox } = bundle.dimensions;
  if (!(width > 0) || !(height > 0) || !Number.isFinite(width) || !Number.isFinite(height)) issues.push("Bundle dimensions must be finite positive values.");
  if (viewBox !== `0 0 ${width} ${height}`) issues.push("Bundle viewBox must match its canonical dimensions.");
  if (!bundle.outer.category.trim()) issues.push("Outer silhouette category is required.");
  if (!isApprovedProvenance(bundle.outer.provenance)) issues.push("Outer silhouette provenance/license is not approved for commercial use.");
  if (!bundle.outer.assetPath.startsWith("/templates/") || !bundle.outer.assetPath.endsWith(".svg")) issues.push("Outer silhouette must reference a catalog SVG under /templates/.");
  if (!bundle.inner.category.trim()) issues.push("Inner geometry category is required independently of the outer category.");
  if (bundle.inner.provenance.kind === "generated" && !bundle.inner.provenance.generatorId) issues.push("Generated inner geometry needs a stable generator id.");
  if (bundle.inner.provenance.kind === "generated" && bundle.inner.geometryPath && (!bundle.inner.geometryPath.startsWith("/templates/") || !bundle.inner.geometryPath.endsWith(".json"))) issues.push("Generated geometry cache must reference a catalog JSON asset under /templates/.");
  if (bundle.inner.provenance.kind === "curated") {
    try {
      if (!bundle.inner.provenance.sourceUrl || new URL(bundle.inner.provenance.sourceUrl).protocol !== "https:" || !bundle.inner.provenance.licenseId || bundle.inner.provenance.commercialUseAllowed !== true) issues.push("Curated inner geometry needs approved HTTPS commercial-use provenance.");
    } catch { issues.push("Curated inner geometry source URL is invalid."); }
  }
  if (bundle.inner.provenance.kind === "curated" && (!bundle.inner.geometryPath || !bundle.inner.geometryPath.startsWith("/templates/") || !bundle.inner.geometryPath.endsWith(".json"))) issues.push("Curated inner geometry must reference a catalog JSON asset under /templates/.");
  if (!Number.isInteger(bundle.inner.pieceCount) || bundle.inner.pieceCount < 1) issues.push("Inner geometry piece count must be positive.");
  if (bundle.artworkOptions.length === 0) issues.push("At least one artwork option is required.");
  const artworkIds = new Set<string>();
  for (const option of bundle.artworkOptions) {
    if (!idPattern.test(option.id) || artworkIds.has(option.id)) issues.push(`Artwork option id is invalid or duplicated: ${option.id}`);
    artworkIds.add(option.id);
    if (!option.assetPath.startsWith("/templates/")) issues.push(`Artwork ${option.id} must be stored under /templates/.`);
    if (option.width !== width || option.height !== height) issues.push(`Artwork ${option.id} dimensions do not match the bundle canvas.`);
    if (!isApprovedProvenance(option.provenance)) issues.push(`Artwork ${option.id} provenance/license is not approved for commercial use.`);
  }
  if (bundle.status === "validated") {
    for (const [key, passed] of Object.entries(bundle.validation)) if (!passed) issues.push(`Validated bundle is missing required check: ${key}.`);
    if (!bundle.outer.closedContour) issues.push("Validated bundle must have a closed outer silhouette.");
    if (bundle.inner.status !== "validated") issues.push("Validated bundle must use validated inner geometry.");
  }
  return issues;
}

export function isTemplateBundleSelectable(bundle: TemplateBundle): boolean {
  return bundle.status === "validated" && validateTemplateBundle(bundle).length === 0;
}
