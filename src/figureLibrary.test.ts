import {describe,expect,it} from "vitest";
import {publishFigure,validateFigureAsset,validateFigureManifest,type FigureAsset,type FigureManifest} from "./figureLibrary";
const base:FigureAsset={id:"african-elephant",version:1,name:"African Elephant",slug:"african-elephant",category:"african",tags:["elephant","africa"],roles:["outer-silhouette","inner-piece"],format:"svg",assetPath:"/figures/african/african-elephant.svg",previewPath:"/figures/african/african-elephant-preview.svg",source:{name:"Original artwork",url:"https://example.org/elephant",creator:"Studio",license:"CC0-1.0",commercialUseAllowed:true},geometry:{viewBox:"0 0 1000 700",closedContour:true,componentCount:1,hasHoles:false,normalized:true},status:"review",createdAt:"2026-01-01T00:00:00Z",updatedAt:"2026-01-01T00:00:00Z"};
describe("figure library",()=>{
 it("accepts a complete documented figure",()=>expect(validateFigureAsset(base)).toEqual([]));
 it("blocks unknown licenses from publication",()=>expect(()=>publishFigure({schemaVersion:1,figures:[{...base,source:{...base.source,license:"unknown"}}]},"african-elephant")).toThrow("Unknown license"));
 it("blocks commercial publication of non-commercial artwork",()=>expect(validateFigureAsset({...base,status:"published",source:{...base.source,commercialUseAllowed:false}}).join(" ")).toContain("Non-commercial"));
 it("rejects duplicate ids and paths",()=>expect(validateFigureManifest({schemaVersion:1,figures:[base,{...base,name:"Copy"}]}).join(" ")).toContain("Duplicate figure id"));
 it("publishes a reviewed eligible figure",()=>expect(publishFigure({schemaVersion:1,figures:[base]},"african-elephant").figures[0].status).toBe("published"));
});
