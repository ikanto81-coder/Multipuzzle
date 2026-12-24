import type { Point } from "./geometry";
import type { CutEdge, CutPattern, CutPiece, CutStyle, EdgeUse } from "./cutGeometry";
import { validateCutPattern } from "./cutGeometry";

export type IndependentStyle = "organic" | "maze" | "dendrite";
type Rect = { x: number; y: number; w: number; h: number };
type Poly = Point[];

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const rnd = (seed: number) => {
  let s = seed >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
};
const area = (p: Poly) => Math.abs(p.reduce((a, v, i) => { const n = p[(i + 1) % p.length]; return a + v.x * n.y - n.x * v.y; }, 0)) / 2;

function splitPolygon(poly: Poly, nx: number, ny: number, limit: number): [Poly, Poly] {
  const sides: [Poly, Poly] = [[], []];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const da = a.x * nx + a.y * ny - limit, db = b.x * nx + b.y * ny - limit;
    if (da <= 1e-7) sides[0].push(a);
    if (da >= -1e-7) sides[1].push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
      const t = da / (da - db), p = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      sides[0].push(p); sides[1].push(p);
    }
  }
  return sides;
}
const rectPoly = (r: Rect): Poly => [{x:r.x,y:r.y},{x:r.x+r.w,y:r.y},{x:r.x+r.w,y:r.y+r.h},{x:r.x,y:r.y+r.h}];

function organicCells(count: number, width: number, height: number, seed: number): Poly[] {
  const random = rnd(seed), cols = Math.ceil(Math.sqrt(count * width / height)), rows = Math.ceil(count / cols);
  const points: Point[] = Array.from({length: count}, (_, i) => {
    const c=i%cols,r=Math.floor(i/cols),cw=width/cols,ch=height/rows;
    const stagger=(r%2)*cw*.5;
    return {x:clamp((c+.5)*cw+stagger+(random()-.5)*cw*.18,2,width-2),y:clamp((r+.5)*ch+(random()-.5)*ch*.18,2,height-2)};
  });
  // Centroidal relaxation creates a more even, independently generated organic cell field.
  for(let pass=0;pass<3;pass++){
    const cells=points.map((a,i)=>{
      let p=rectPoly({x:0,y:0,w:width,h:height});
      for(let j=0;j<points.length&&p.length;j++){if(i===j)continue;const b=points[j],nx=b.x-a.x,ny=b.y-a.y,limit=(b.x*b.x+b.y*b.y-a.x*a.x-a.y*a.y)/2;p=splitPolygon(p,nx,ny,limit)[0];}
      if(p.length>=3){let cx=0,cy=0;for(const v of p){cx+=v.x;cy+=v.y;}return {x:cx/p.length,y:cy/p.length};}return a;
    });
    points.forEach((p,i)=>{p.x=clamp(cells[i].x,1,width-1);p.y=clamp(cells[i].y,1,height-1);});
  }
  return points.map((a,i)=>{
    let p=rectPoly({x:0,y:0,w:width,h:height});
    for(let j=0;j<points.length&&p.length;j++){if(i===j)continue;const b=points[j],nx=b.x-a.x,ny=b.y-a.y,limit=(b.x*b.x+b.y*b.y-a.x*a.x-a.y*a.y)/2;p=splitPolygon(p,nx,ny,limit)[0];}
    return p;
  }).filter(p=>p.length>=3);
}

function mazeCells(count: number, width: number, height: number, seed: number): Poly[] {
  const random=rnd(seed), target=Math.max(4,Math.min(400,count)), cols=Math.ceil(Math.sqrt(target*width/height)), rows=Math.ceil(target/cols);
  const xs=[0],ys=[0];
  for(let c=1;c<cols;c++) xs.push(width*c/cols+(random()-.5)*width/cols*.22);
  for(let r=1;r<rows;r++) ys.push(height*r/rows+(random()-.5)*height/rows*.22);
  xs.push(width);ys.push(height);
  // Orthogonal corridor-like rooms with alternating offsets form a maze rhythm rather than Voronoi cells.
  const polys:Poly[]=[];
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const insetX=(r%2===0?1:-1)*Math.min(width/cols*.035,8), insetY=(c%2===0?1:-1)*Math.min(height/rows*.035,8);
    const left=c===0?0:xs[c]+insetX, right=c===cols-1?width:xs[c+1]+insetX;
    const top=r===0?0:ys[r]+insetY, bottom=r===rows-1?height:ys[r+1]+insetY;
    const x0=clamp(left,0,width),x1=clamp(right,x0+2,width),y0=clamp(top,0,height),y1=clamp(bottom,y0+2,height);
    polys.push([{x:x0,y:y0},{x:x1,y:y0},{x:x1,y:y1},{x:x0,y:y1}]);
  }
  return polys;
}

function dendriteCells(count: number, width: number, height: number, seed: number): Poly[] {
  const random=rnd(seed), target=Math.max(4,Math.min(400,count));
  let regions:Poly[]=[rectPoly({x:0,y:0,w:width,h:height})];
  // Recursive branching cuts alternate oblique directions and prioritize the largest remaining region.
  while(regions.length<target){
    regions.sort((a,b)=>area(b)-area(a));
    const p=regions.shift()!;
    if(p.length<4){regions.push(p);break;}
    const xs=p.map(v=>v.x),ys=p.map(v=>v.y),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
    const vertical=(regions.length%2===0) !== (random()>.58);
    const t=.38+random()*.24, angle=(random()-.5)*.22;
    const nx=vertical?1:angle,ny=vertical?angle:1;
    const cx=minX+(maxX-minX)*t,cy=minY+(maxY-minY)*t;
    const limit=cx*nx+cy*ny;
    const [a,b]=splitPolygon(p,nx,ny,limit);
    if(a.length>=3&&b.length>=3&&area(a)>12&&area(b)>12)regions.push(a,b);else regions.push(p);
    if(regions.length===1)break;
  }
  return regions;
}

function toCanonical(style: IndependentStyle, polygons: Poly[], width: number, height: number): CutPattern {
  const edges:CutEdge[]=[], map=new Map<string,CutEdge>(), pieces:CutPiece[]=[];
  const q=(v:number)=>Number(v.toFixed(3));
  const vk=(p:Point)=>`${q(p.x)},${q(p.y)}`;
  const ek=(a:Point,b:Point)=>{const x=vk(a),y=vk(b);return x<y?`${x}|${y}`:`${y}|${x}`;};
  polygons.forEach((poly,id)=>{
    const uses:EdgeUse[]=[];
    poly.forEach((a,i)=>{
      const b=poly[(i+1)%poly.length],key=ek(a,b);
      let edge=map.get(key);
      if(!edge){edge={id:`ind:${style}:${key}`,a:{x:q(from.x),y:q(from.y)},b:{x:q(to.x),y:q(to.y)},kind:"organic",ownerPieceIds:[]};map.set(key,edge);edges.push(edge);}
      if(!edge.ownerPieceIds.includes(id))edge.ownerPieceIds.push(id);
      const forward=vk(a)===vk(edge.a);uses.push({edgeId:edge.id,reversed:!forward});
    });
    pieces.push({id,row:-1,col:-1,path:"",edges:uses});
  });
  for(const edge of edges){
    if(edge.ownerPieceIds.length===1)edge.kind="outer";
    else if(style==="maze")edge.kind="grid";
    else if(style==="dendrite")edge.kind="handcrafted";
    else edge.kind="organic";
  }
  const lookup=new Map(edges.map(e=>[e.id,e]));
  for(const piece of pieces){
    const first=lookup.get(piece.edges[0].edgeId)!;
    const start=piece.edges[0].reversed?first.b:first.a;
    const commands=piece.edges.map(use=>{const e=lookup.get(use.edgeId)!;const end=use.reversed?e.a:e.b;return `L ${q(end.x)} ${q(end.y)}`;});
    piece.path=`M ${q(start.x)} ${q(start.y)} ${commands.join(" ")} Z`;
  }
  return {width,height,rows:1,cols:pieces.length,style,pieces,edges};
}

export function generateIndependentCutPattern(style:IndependentStyle,count=80,seed=17,width=1000,height=700):CutPattern{
  const safe=Math.max(4,Math.min(400,Math.round(count)));
  const polygons=style==="organic"?organicCells(safe,width,height,seed):style==="maze"?mazeCells(safe,width,height,seed):dendriteCells(safe,width,height,seed);
  return toCanonical(style,polygons,width,height);
}

export function validateIndependentCutPattern(pattern:CutPattern){
  const base=validateCutPattern(pattern),issues=[...base.issues];
  const coverage=pattern.pieces.reduce((sum,p)=>{
    const coords=[...p.path.matchAll(/[-]?[0-9]+(?:\.[0-9]+)?/g)].map(m=>Number(m[0]));
    if(coords.length<6)return sum;
    const pts=Array.from({length:Math.floor(coords.length/2)},(_,i)=>({x:coords[i*2],y:coords[i*2+1]}));
    return sum+area(pts);
  },0);
  if(!Number.isFinite(coverage))issues.push("Non-finite partition area.");
  const boardArea=pattern.width*pattern.height;
  if(Math.abs(coverage-boardArea)/boardArea>0.002)issues.push("Partition coverage differs from board area by more than 0.2%.");
  return {valid:issues.length===0,issues,pieceCount:pattern.pieces.length,edgeCount:pattern.edges.length,coverage:coverage/boardArea};
}
