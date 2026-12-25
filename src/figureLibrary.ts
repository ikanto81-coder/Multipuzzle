export const figureCategories = [
 "farm","forest","aquatic","birds","african","antarctic","north-american-mountain","insects-underground","dinosaurs","geometric","logos","botanical"
] as const;
export type FigureCategory = typeof figureCategories[number];
export type FigureRole = "outer-silhouette" | "inner-piece" | "both";
export type FigureStatus = "draft" | "review" | "published" | "archived";
export type FigureLicense = "CC0-1.0" | "PDM-1.0" | "CC-BY-4.0" | "CC-BY-3.0" | "CC-BY-SA-4.0" | "CC-BY-SA-3.0" | "custom" | "unknown";
export type FigureAsset = {
 id:string; version:number; name:string; slug:string; category:FigureCategory; tags:string[];
 roles:FigureRole[]; format:"svg"; assetPath:string; previewPath:string;
 source:{name:string;url:string;creator?:string;license:FigureLicense;licenseUrl?:string;attribution?:string;commercialUseAllowed:boolean;derivativeShareAlike?:boolean};
 geometry:{viewBox:string;closedContour:boolean;componentCount:number;hasHoles:boolean;normalized:boolean};
 status:FigureStatus; createdAt:string; updatedAt:string;
};
export type FigureManifest = {schemaVersion:1;figures:FigureAsset[]};
const slugPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export function validateFigureAsset(f:FigureAsset):string[]{
 const errors:string[]=[];
 if(!f.id.trim()) errors.push("Figure id is required.");
 if(!Number.isInteger(f.version)||f.version<1) errors.push("Version must be a positive integer.");
 if(!f.name.trim()) errors.push("Figure name is required.");
 if(!slugPattern.test(f.slug)) errors.push("Slug must use lowercase letters, numbers and hyphens.");
 if(!figureCategories.includes(f.category)) errors.push("Unknown figure category.");
 if(!f.roles.length) errors.push("At least one figure role is required.");
 if(!f.assetPath.startsWith("/figures/")||!f.assetPath.endsWith(".svg")) errors.push("Figure asset must be a catalog SVG under /figures/.");
 if(!f.previewPath.startsWith("/figures/")) errors.push("Preview must be stored under /figures/.");
 if(!f.source.name.trim()||!f.source.url.trim()) errors.push("Source name and source URL are required.");
 if(f.source.license==="unknown") errors.push("Unknown license cannot be published.");
 if(f.source.license==="custom"&&!f.source.licenseUrl) errors.push("Custom license needs a license URL or documented permission.");
 if(!f.source.commercialUseAllowed&&f.status==="published") errors.push("Non-commercial assets cannot be published in the commercial catalog.");
 if(!f.geometry.viewBox.trim()) errors.push("SVG viewBox is required.");
 if(!f.geometry.closedContour) errors.push("Figure contour must be closed.");
 if(f.geometry.componentCount<1) errors.push("At least one connected component is required.");
 if(!f.geometry.normalized) errors.push("Figure geometry must be normalized before review.");
 return errors;
}
export function validateFigureManifest(manifest:FigureManifest):string[]{
 const errors:string[]=[];
 if(manifest.schemaVersion!==1) errors.push("Unsupported figure manifest schema.");
 const ids=new Set<string>(), paths=new Set<string>();
 for(const f of manifest.figures){
  for(const error of validateFigureAsset(f)) errors.push(`${f.id||"unnamed"}: ${error}`);
  if(ids.has(f.id)) errors.push(`Duplicate figure id: ${f.id}`); ids.add(f.id);
  if(paths.has(f.assetPath)) errors.push(`Duplicate figure asset path: ${f.assetPath}`); paths.add(f.assetPath);
 }
 return errors;
}
export function publishFigure(manifest:FigureManifest,id:string):FigureManifest{
 const figure=manifest.figures.find(f=>f.id===id);
 if(!figure) throw new Error(`Unknown figure: ${id}`);
 const candidate={...figure,status:"published" as const};
 const errors=validateFigureAsset(candidate);
 if(errors.length) throw new Error(errors.join(" "));
 return {...manifest,figures:manifest.figures.map(f=>f.id===id?candidate:f)};
}

export type SvgInspection = { valid: boolean; viewBox: string; componentCount: number; closedContour: boolean; normalized: boolean; issues: string[] };

/** Strictly inspect a small, passive SVG subset suitable for fixed catalog geometry. */
export function inspectSvgMarkup(svg: string): SvgInspection {
 const issues: string[] = [];
 const root = svg.match(/<svg\\b([^>]*)>/i);
 if (!root) issues.push("SVG root element is missing.");
 const forbidden = /<!DOCTYPE|<!ENTITY|<script\\b|<foreignObject\\b|<image\\b|<use\\b|<animate\\b|<set\\b|<style\\b|<filter\\b|<iframe\\b|javascript:|data:|url\\s*\\(|\\son[a-z]+\\s*=/i;
 if (forbidden.test(svg)) issues.push("SVG contains active content, external references or unsafe attributes.");
 const allowedTags = new Set(["svg", "g", "path", "rect", "circle", "ellipse", "polygon"]);
 const tags = [...svg.matchAll(/<\\/?([a-z][\\w:-]*)\\b/gi)].map(match => match[1].toLowerCase());
 if (tags.some(tag => !allowedTags.has(tag))) issues.push("SVG contains unsupported elements; use only svg, g and closed vector shapes.");
 const allowedAttributes = new Set(["xmlns", "viewbox", "width", "height", "d", "x", "y", "cx", "cy", "r", "rx", "ry", "points", "fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "fill-rule", "transform", "opacity", "fill-opacity", "stroke-opacity", "id"]);
 for (const match of svg.matchAll(/<([a-z][\\w:-]*)\\b([^>]*)>/gi)) {
  const tag = match[1].toLowerCase();
  const attrs = match[2];
  for (const attr of attrs.matchAll(/([a-z_:][\\w:.-]*)\\s*=/gi)) {
   if (!allowedAttributes.has(attr[1].toLowerCase())) issues.push(`Unsupported SVG attribute: ${attr[1]}.`);
  }
  if (tag === "path") {
   const d = attrs.match(/\\bd\\s*=\\s*(["'])(.*?)\\1/i)?.[2] ?? "";
   if (!d.trim() || !/[zZ]\\s*$/.test(d.trim())) issues.push("Every SVG path must have a closed contour ending in Z.");
  }
  if (tag === "polygon" && !/\\bpoints\\s*=\\s*(["']).+?\\1/i.test(attrs)) issues.push("SVG polygon is missing points.");
 }
 const namespaceValid = (root?.[1].includes('xmlns="http://www.w3.org/2000/svg"') ?? false) || (root?.[1].includes("xmlns='http://www.w3.org/2000/svg'") ?? false);
 if (!namespaceValid) issues.push("SVG namespace is missing or invalid.");
 const viewBox = root?.[1].match(/\\bviewBox\\s*=\\s*(["'])(.*?)\\1/i)?.[2] ?? "";
 const dimensions = viewBox.trim().split(/[ ,]+/).map(Number);
 if (dimensions.length !== 4 || !dimensions.every(Number.isFinite) || dimensions[2] <= 0 || dimensions[3] <= 0) {
  issues.push("SVG needs a finite positive viewBox.");
 }
 const shapeTags = tags.filter(tag => ["path", "rect", "circle", "ellipse", "polygon"].includes(tag));
 if (shapeTags.length === 0) issues.push("SVG has no closed vector shapes.");
 return {
  valid: issues.length === 0,
  viewBox,
  componentCount: shapeTags.length,
  closedContour: issues.every(issue => !issue.includes("closed contour") && !issue.includes("no closed vector shapes")),
  normalized: viewBox.trim() === "0 0 1000 1000",
  issues
 };
}
