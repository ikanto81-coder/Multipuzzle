import type { Point } from "./geometry";
import type { CutEdge, CutPattern, CutPiece, EdgeUse } from "./cutGeometry";
import { validateCutPattern } from "./cutGeometry";

export type IndependentStyle = "organic" | "maze" | "dendrite";
type Poly = Point[];

const clamp = (v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
const rnd=(seed:number)=>{let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};};
const area=(p:Poly)=>Math.abs(p.reduce((sum,v,i)=>{const n=p[(i+1)%p.length];return sum+v.x*n.y-n.x*v.y;},0))/2;
const rectPoly=(w:number,h:number):Poly=>[{x:0,y:0},{x:w,y:0},{x:w,y:h},{x:0,y:h}];

function splitPolygon(poly:Poly,nx:number,ny:number,limit:number):[Poly,Poly]{
  const sides:[Poly,Poly]=[[],[]];
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],da=a.x*nx+a.y*ny-limit,db=b.x*nx+b.y*ny-limit;
    if(da<=1e-7)sides[0].push(a);
    if(da>=-1e-7)sides[1].push(a);
    if((da<0&&db>0)||(da>0&&db<0)){
      const t=da/(da-db),p={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
      sides[0].push(p);sides[1].push(p);
    }
  }
  return sides;
}

function organicCells(count:number,width:number,height:number,seed:number):Poly[]{
  const random=rnd(seed),cols=Math.ceil(Math.sqrt(count*width/height)),rows=Math.ceil(count/cols);
  const points:Point[]=Array.from({length:count},(_,i)=>{
    const c=i%cols,r=Math.floor(i/cols),cw=width/cols,ch=height/rows;
    return {x:clamp((c+.5)*cw+(r%2)*cw*.35+(random()-.5)*cw*.16,1,width-1),y:clamp((r+.5)*ch+(random()-.5)*ch*.16,1,height-1)};
  });
  for(let pass=0;pass<3;pass++){
    const moved=points.map((a,i)=>{
      let poly=rectPoly(width,height);
      for(let j=0;j<points.length&&poly.length;j++){if(i===j)continue;const b=points[j],nx=b.x-a.x,ny=b.y-a.y,limit=(b.x*b.x+b.y*b.y-a.x*a.x-a.y*a.y)/2;poly=splitPolygon(poly,nx,ny,limit)[0];}
      if(poly.length<3)return a;
      let x=0,y=0;for(const p of poly){x+=p.x;y+=p.y;}return {x:x/poly.length,y:y/poly.length};
    });
    points.forEach((p,i)=>{p.x=clamp(moved[i].x,1,width-1);p.y=clamp(moved[i].y,1,height-1);});
  }
  return points.map((a,i)=>{
    let poly=rectPoly(width,height);
    for(let j=0;j<points.length&&poly.length;j++){if(i===j)continue;const b=points[j],nx=b.x-a.x,ny=b.y-a.y,limit=(b.x*b.x+b.y*b.y-a.x*a.x-a.y*a.y)/2;poly=splitPolygon(poly,nx,ny,limit)[0];}
    return poly;
  }).filter(p=>p.length>=3);
}

function mazeCells(count:number,width:number,height:number,seed:number):Poly[]{
  const random=rnd(seed),cols=Math.ceil(Math.sqrt(count*width/height)),rows=Math.ceil(count/cols);
  const xs=[0],ys=[0];
  for(let c=1;c<cols;c++)xs.push(width*c/cols+(random()-.5)*width/cols*.22);
  for(let r=1;r<rows;r++)ys.push(height*r/rows+(random()-.5)*height/rows*.22);
  xs.push(width);ys.push(height);
  const cells:Poly[]=[];
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const x0=xs[c],x1=xs[c+1],y0=ys[r],y1=ys[r+1];
    cells.push([{x:x0,y:y0},{x:x1,y:y0},{x:x1,y:y1},{x:x0,y:y1}]);
  }
  return cells;
}

function dendriteCells(count:number,width:number,height:number,seed:number):Poly[]{
  const random=rnd(seed);let regions:Poly[]=[rectPoly(width,height)];
  while(regions.length<count){
    regions.sort((a,b)=>area(b)-area(a));
    const poly=regions.shift()!;
    const xs=poly.map(p=>p.x),ys=poly.map(p=>p.y),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
    const vertical=(regions.length%2===0)!==(random()>.58),t=.38+random()*.24,angle=(random()-.5)*.22;
    const nx=vertical?1:angle,ny=vertical?angle:1,cx=minX+(maxX-minX)*t,cy=minY+(maxY-minY)*t;
    const [a,b]=splitPolygon(poly,nx,ny,cx*nx+cy*ny);
    if(a.length>=3&&b.length>=3&&area(a)>12&&area(b)>12)regions.push(a,b);else regions.push(poly);
    if(regions.length===1)break;
  }
  return regions;
}

function toCanonical(style:IndependentStyle,polygons:Poly[],width:number,height:number):CutPattern{
  const edges:CutEdge[]=[],edgeMap=new Map<string,CutEdge>(),pieces:CutPiece[]=[];
  const q=(v:number)=>Number(v.toFixed(3)),vertexKey=(p:Point)=>`${q(p.x)},${q(p.y)}`;
  const edgeKey=(a:Point,b:Point)=>{const x=vertexKey(a),y=vertexKey(b);return x<y?`${x}|${y}`:`${y}|${x}`;};
  const allVertices=polygons.flat();
  const splitAtVertices=(a:Point,b:Point):Point[]=>{
    const dx=b.x-a.x,dy=b.y-a.y,len2=dx*dx+dy*dy;
    const points=allVertices.map(p=>({p,t:len2?((p.x-a.x)*dx+(p.y-a.y)*dy)/len2:0}))
      .filter(({p,t})=>t>1e-7&&t<1-1e-7&&Math.abs((p.x-a.x)*dy-(p.y-a.y)*dx)<1e-3)
      .sort((u,v)=>u.t-v.t);
    return [a,...points.map(item=>item.p),b];
  };
  polygons.forEach((poly,id)=>{
    const uses:EdgeUse[]=[];
    poly.forEach((a,i)=>{
      const b=poly[(i+1)%poly.length],segments=splitAtVertices(a,b);
      for(let j=0;j<segments.length-1;j++){
        const from=segments[j],to=segments[j+1],key=edgeKey(from,to);
        let edge=edgeMap.get(key);
        if(!edge){edge={id:`ind:${style}:${key}`,a:{x:q(from.x),y:q(from.y)},b:{x:q(to.x),y:q(to.y)},kind:"organic",ownerPieceIds:[]};edgeMap.set(key,edge);edges.push(edge);}
        if(!edge.ownerPieceIds.includes(id))edge.ownerPieceIds.push(id);
        uses.push({edgeId:edge.id,reversed:vertexKey(from)!==vertexKey(edge.a)});
      }
    });
    pieces.push({id,row:-1,col:-1,path:"",edges:uses});
  });
  for(const edge of edges){
    if(edge.ownerPieceIds.length===1)edge.kind="outer";
    else if(style==="maze")edge.kind="grid";
    else if(style==="dendrite")edge.kind="handcrafted";
    else edge.kind="organic";
  }
  const lookup=new Map(edges.map(edge=>[edge.id,edge]));
  for(const piece of pieces){
    const first=lookup.get(piece.edges[0].edgeId)!;
    const start=piece.edges[0].reversed?first.b:first.a;
    const commands=piece.edges.map(use=>{const edge=lookup.get(use.edgeId)!;const end=use.reversed?edge.a:edge.b;return `L ${q(end.x)} ${q(end.y)}`;});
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
    const coords=[...p.path.matchAll(/-?[0-9]+(?:\\.[0-9]+)?/g)].map(m=>Number(m[0]));
    if(coords.length<6)return sum;
    const points=Array.from({length:Math.floor(coords.length/2)},(_,i)=>({x:coords[i*2],y:coords[i*2+1]}));
    return sum+area(points);
  },0);
  if(!Number.isFinite(coverage))issues.push("Non-finite partition area.");
  const boardArea=pattern.width*pattern.height;
  if(Math.abs(coverage-boardArea)/boardArea>0.002)issues.push("Partition coverage differs from board area by more than 0.2%.");
  return {valid:issues.length===0,issues,pieceCount:pattern.pieces.length,edgeCount:pattern.edges.length,coverage:coverage/boardArea};
}
