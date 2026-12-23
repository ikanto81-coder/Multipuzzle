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
