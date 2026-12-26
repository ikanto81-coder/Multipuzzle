import {describe,expect,it} from "vitest";
import {createForegroundMask,extractSilhouette,traceMaskContour} from "./silhouetteExtraction";
describe("uploaded silhouette extraction",()=>{
 it("uses alpha transparency for logos",()=>{
  const data=new Uint8ClampedArray(4*4*4);
  for(let p=0;p<16;p++) data[p*4+3]=0;
  for(const [x,y] of [[1,1],[2,1],[1,2],[2,2]]) data[(y*4+x)*4+3]=255;
  const r=extractSilhouette({width:4,height:4,data});
  expect(r.method).toBe("alpha"); expect(r.occupiedPixels).toBe(4); expect(r.path).toContain("Z");
 });
 it("removes border-connected flat background",()=>{
  const data=new Uint8ClampedArray(5*5*4);
  for(let p=0;p<25;p++){data[p*4]=255;data[p*4+1]=255;data[p*4+2]=255;data[p*4+3]=255;}
  for(let y=1;y<=3;y++)for(let x=1;x<=3;x++){const i=(y*5+x)*4;data[i]=0;data[i+1]=0;data[i+2]=0;}
  const r=createForegroundMask({width:5,height:5,data});
  expect(r.method).toBe("border-background");expect(r.mask.reduce((a,b)=>a+b,0)).toBe(9);
 });
 it("rejects empty masks",()=>expect(()=>extractSilhouette({width:2,height:2,data:new Uint8ClampedArray(16)})).toThrow());
});

 it("traces every disconnected foreground component",()=>{
  const mask=new Uint8Array(7*3);
  mask[1*7+1]=1; mask[1*7+2]=1; mask[1*7+5]=1;
  const path=traceMaskContour(mask,7,3);
  expect((path.match(/M /g)??[]).length).toBe(2);
  expect((path.match(/ Z/g)??[]).length).toBe(2);
 });
 it("preserves an interior hole as a separate reversed contour",()=>{
  const mask=new Uint8Array(5*5);
  for(let y=1;y<=3;y++)for(let x=1;x<=3;x++)if(!(x===2&&y===2))mask[y*5+x]=1;
  const path=traceMaskContour(mask,5,5);
  expect((path.match(/M /g)??[]).length).toBe(2);
  expect((path.match(/ Z/g)??[]).length).toBe(2);
 });
 it("keeps a silhouette touching the raster edge closed",()=>{
  const mask=new Uint8Array(4*4);
  for(let y=0;y<2;y++)for(let x=0;x<2;x++)mask[y*4+x]=1;
  const path=traceMaskContour(mask,4,4);
  expect((path.match(/M /g)??[]).length).toBe(1);
  expect((path.match(/ Z/g)??[]).length).toBe(1);
 });
 it("keeps diagonally touching foreground cells as closed contours",()=>{
  const mask=new Uint8Array(3*3);
  mask[0]=1; mask[4]=1;
  const path=traceMaskContour(mask,3,3);
  expect((path.match(/M /g)??[]).length).toBe(2);
  expect((path.match(/ Z/g)??[]).length).toBe(2);
 });
