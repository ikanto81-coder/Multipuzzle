import type { Point } from "./geometry";
import type { CutEdge, CutPattern, CutPiece, EdgeUse } from "./cutGeometry";
import { validateCutPattern } from "./cutGeometry";
import { generateMazeTopology } from "./mazeTopology";

export type IndependentStyle = "organic" | "maze" | "dendrite" | "handcrafted";
export type OrganicVariant = "amoeba" | "coral";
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

function organicCells(count:number,width:number,height:number,seed:number,variant:OrganicVariant):Poly[]{
  const random=rnd(seed),cols=Math.ceil(Math.sqrt(count*width/height)),rows=Math.ceil(count/cols);
  const points:Point[]=Array.from({length:count},(_,i)=>{
    const c=i%cols,r=Math.floor(i/cols),cw=width/cols,ch=height/rows;
    const wave = variant === "coral" ? Math.sin((r + 1) * 1.7 + seed * 0.013) * cw * 0.1 : 0;
    const jitter = variant === "amoeba" ? 0.16 : 0.34;
    return {
      x: clamp((c + .5) * cw + (r % 2) * cw * .35 + wave + (random() - .5) * cw * jitter, 1, width - 1),
      y: clamp((r + .5) * ch + (random() - .5) * ch * jitter, 1, height - 1)
    };
  });
  const relaxationPasses = variant === "amoeba" ? 4 : 1;
  for(let pass=0;pass<relaxationPasses;pass++){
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

function handcraftedCells(count:number,width:number,height:number,seed:number):Poly[]{
  const random=rnd(seed ^ 0x6d2b79f5),cols=Math.ceil(Math.sqrt(count*width/height)),rows=Math.ceil(count/cols);
  const points:Point[]=Array.from({length:count},(_,i)=>{
    const col=i%cols,row=Math.floor(i/cols),cw=width/cols,ch=height/rows;
    return {
      x:clamp((col+.5)*cw+(random()-.5)*cw*.58,1,width-1),
      y:clamp((row+.5)*ch+(random()-.5)*ch*.58,1,height-1)
    };
  });
  return points.map((a,i)=>{
    let poly=rectPoly(width,height);
    for(let j=0;j<points.length&&poly.length;j++){
      if(i===j)continue;
      const b=points[j],nx=b.x-a.x,ny=b.y-a.y;
      const limit=(b.x*b.x+b.y*b.y-a.x*a.x-a.y*a.y)/2;
      poly=splitPolygon(poly,nx,ny,limit)[0];
    }
    return poly;
  }).filter(poly=>poly.length>=3);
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

function toCanonical(style:IndependentStyle,polygons:Poly[],width:number,height:number,seed:number,organicVariant:OrganicVariant = "amoeba",smoothEdges=true):CutPattern{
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
    if(edge.ownerPieceIds.length===1){edge.kind="outer";continue;}
    if(style==="maze"){edge.kind="grid";continue;}
    if(!smoothEdges){edge.kind=style==="handcrafted"?"handcrafted":"organic";continue;}
    if(style==="dendrite"){edge.kind="handcrafted";continue;}
    if(style==="handcrafted"){
      edge.kind="handcrafted";
      const dx=edge.b.x-edge.a.x,dy=edge.b.y-edge.a.y,length=Math.hypot(dx,dy);
      const hash=Array.from(edge.id).reduce((value,char)=>Math.imul(value^char.charCodeAt(0),16777619)>>>0,seed>>>0);
      const sign=hash%2===0?1:-1,amplitude=Math.min(length*.075,Math.min(width,height)*.014)*sign;
      const nx=-dy/(length||1),ny=dx/(length||1);
      edge.control1={x:q(edge.a.x+dx/3+nx*amplitude*.72),y:q(edge.a.y+dy/3+ny*amplitude*.72)};
      edge.control2={x:q(edge.a.x+dx*2/3+nx*amplitude*1.12),y:q(edge.a.y+dy*2/3+ny*amplitude*1.12)};
      continue;
    }
    edge.kind="organic";
    const dx=edge.b.x-edge.a.x,dy=edge.b.y-edge.a.y,length=Math.hypot(dx,dy);
    const hash=Array.from(edge.id).reduce((value,char)=>Math.imul(value^char.charCodeAt(0),16777619)>>>0,seed>>>0);
    const sign=hash%2===0?1:-1;
    const amplitude=Math.min(length*(organicVariant === "amoeba" ? .045 : .065),Math.min(width,height)*.009)*sign;
    const nx=-dy/(length||1),ny=dx/(length||1);
    const secondOffset = organicVariant === "coral" ? -amplitude * .72 : amplitude;
    const firstOffset = organicVariant === "coral" ? amplitude * 1.18 : amplitude;
    edge.control1={x:q(edge.a.x+dx/3+nx*firstOffset),y:q(edge.a.y+dy/3+ny*firstOffset)};
    edge.control2={x:q(edge.a.x+dx*2/3+nx*secondOffset),y:q(edge.a.y+dy*2/3+ny*secondOffset)};
  }
  const lookup=new Map(edges.map(edge=>[edge.id,edge]));
  for(const piece of pieces){
    const first=lookup.get(piece.edges[0].edgeId)!;
    const start=piece.edges[0].reversed?first.b:first.a;
    const commands=piece.edges.map(use=>{
      const edge=lookup.get(use.edgeId)!,finish=use.reversed?edge.a:edge.b;
      if((edge.kind!=="organic"&&edge.kind!=="handcrafted")||!edge.control1||!edge.control2)return `L ${q(finish.x)} ${q(finish.y)}`;
      const c1=use.reversed?edge.control2:edge.control1,c2=use.reversed?edge.control1:edge.control2;
      return `C ${q(c1.x)} ${q(c1.y)} ${q(c2.x)} ${q(c2.y)} ${q(finish.x)} ${q(finish.y)}`;
    });
    piece.path=`M ${q(start.x)} ${q(start.y)} ${commands.join(" ")} Z`;
  }
  return {width,height,rows:1,cols:pieces.length,style,pieces,edges};
}

export function generateIndependentCutCells(style:IndependentStyle,count=80,seed=17,width=1000,height=700,organicVariant:OrganicVariant="amoeba"):Poly[]{
  const safe=Math.max(4,Math.min(400,Math.round(count)));
  return style==="organic"?organicCells(safe,width,height,seed,organicVariant):style==="maze"?mazeCells(safe,width,height,seed):style==="dendrite"?dendriteCells(safe,width,height,seed):handcraftedCells(safe,width,height,seed);
}

export function generateIndependentCutPattern(style:IndependentStyle,count=80,seed=17,width=1000,height=700,organicVariant:OrganicVariant="amoeba",smoothEdges=true):CutPattern{
  const safe=Math.max(4,Math.min(400,Math.round(count)));
  const polygons=generateIndependentCutCells(style,safe,seed,width,height,organicVariant);
  const pattern = toCanonical(style,polygons,width,height,seed,organicVariant,smoothEdges);
  if (style === "maze") pattern.mazeTopology = generateMazeTopology(Math.ceil(Math.sqrt(safe * width / height)), Math.ceil(safe / Math.ceil(Math.sqrt(safe * width / height))), seed);
  return pattern;
}


function parseLinearPath(path:string):Poly {
  const tokens=path.match(/[MLCZ]|-?(?:\d+\.?\d*|\.\d+)/g) ?? [];
  const points:Poly=[];
  let i=0,command="",current:Point={x:0,y:0};
  const readPoint=(first:string):Point=>{
    if(i>=tokens.length)throw new Error("Malformed piece path.");
    const x=Number(first),y=Number(tokens[i++]);
    if(!Number.isFinite(x)||!Number.isFinite(y))throw new Error("Non-finite piece coordinate.");
    return {x,y};
  };
  while(i<tokens.length){
    const token=tokens[i++];
    if(token==="Z")break;
    if(token==="M"||token==="L"||token==="C"){command=token;continue;}
    if(command==="M"||command==="L"){current=readPoint(token);points.push(current);command="L";continue;}
    if(command==="C"){
      const c1=readPoint(token),c2=readPoint(tokens[i++]),finish=readPoint(tokens[i++]),origin=current;
      for(let step=1;step<=12;step++){
        const t=step/12,u=1-t;
        points.push({x:u*u*u*origin.x+3*u*u*t*c1.x+3*u*t*t*c2.x+t*t*t*finish.x,y:u*u*u*origin.y+3*u*u*t*c1.y+3*u*t*t*c2.y+t*t*t*finish.y});
      }
      current=finish;continue;
    }
    throw new Error("Malformed piece path command.");
  }
  if(points.length<3)throw new Error("Piece outline has fewer than three vertices.");
  return points;
}
function signedArea(poly:Poly):number{
  return poly.reduce((sum,p,i)=>{const n=poly[(i+1)%poly.length];return sum+p.x*n.y-n.x*p.y;},0)/2;
}
function lineIntersection(a:Point,b:Point,c:Point,d:Point):Point{
  const dx=b.x-a.x,dy=b.y-a.y,ex=d.x-c.x,ey=d.y-c.y;
  const denominator=dx*ey-dy*ex;
  if(Math.abs(denominator)<1e-12)return b;
  const t=((c.x-a.x)*ey-(c.y-a.y)*ex)/denominator;
  return {x:a.x+t*dx,y:a.y+t*dy};
}
function convexIntersection(subject:Poly,clip:Poly):Poly{
  let output=subject;
  const orientation=signedArea(clip)>=0?1:-1;
  for(let i=0;i<clip.length&&output.length;i++){
    const a=clip[i],b=clip[(i+1)%clip.length],input=output;output=[];
    const inside=(p:Point)=>orientation*((b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x))>=-1e-7;
    for(let j=0;j<input.length;j++){
      const current=input[j],previous=input[(j+input.length-1)%input.length];
      const ci=inside(current),pi=inside(previous);
      if(ci){if(!pi)output.push(lineIntersection(previous,current,a,b));output.push(current);}
      else if(pi)output.push(lineIntersection(previous,current,a,b));
    }
  }
  return output;
}
function hasSelfIntersection(poly:Poly):boolean{
  const cross=(a:Point,b:Point,c:Point)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  const intersects=(a:Point,b:Point,c:Point,d:Point)=>{
    const x1=cross(a,b,c),x2=cross(a,b,d),x3=cross(c,d,a),x4=cross(c,d,b);
    return x1*x2 < -1e-8 && x3*x4 < -1e-8;
  };
  for(let i=0;i<poly.length;i++)for(let j=i+1;j<poly.length;j++){
    if(j===i||j===(i+1)%poly.length||i===(j+1)%poly.length)continue;
    if(intersects(poly[i],poly[(i+1)%poly.length],poly[j],poly[(j+1)%poly.length]))return true;
  }
  return false;
}

export function validateIndependentCutPattern(pattern:CutPattern){
  const base=validateCutPattern(pattern),issues=[...base.issues],polygons:Poly[]=[];
  for(const piece of pattern.pieces){
    try{
      const polygon=parseLinearPath(piece.path);
      if(hasSelfIntersection(polygon))issues.push(`Piece ${piece.id} has a self-intersecting outline.`);
      if(polygon.some(p=>p.x < -1e-6 || p.y < -1e-6 || p.x > pattern.width+1e-6 || p.y > pattern.height+1e-6))
        issues.push(`Piece ${piece.id} extends beyond the board bounds.`);
      polygons.push(polygon);
    }catch(error){issues.push(`Piece ${piece.id}: ${error instanceof Error?error.message:"invalid outline"}`);}
  }
  const coverage=polygons.reduce((sum,poly)=>sum+area(poly),0);
  if(!Number.isFinite(coverage))issues.push("Non-finite partition area.");
  const boardArea=pattern.width*pattern.height;
  if(Math.abs(coverage-boardArea)/boardArea>0.002)issues.push("Partition coverage differs from board area by more than 0.2%.");
  let overlapArea=0;
  for(let i=0;i<polygons.length;i++)for(let j=i+1;j<polygons.length;j++){
    const intersection=convexIntersection(polygons[i],polygons[j]);
    const overlap=intersection.length>=3?area(intersection):0;
    if(overlap>Math.max(1e-5,boardArea*1e-9)){
      overlapArea+=overlap;
      issues.push(`Pieces ${pattern.pieces[i].id} and ${pattern.pieces[j].id} overlap by ${overlap.toFixed(4)} square units.`);
    }
  }
  return {valid:issues.length===0,issues,pieceCount:pattern.pieces.length,edgeCount:pattern.edges.length,coverage:coverage/boardArea,overlapArea};
}
