export type RasterImage = { width: number; height: number; data: Uint8ClampedArray };
export type SilhouetteOptions = { alphaThreshold?: number; colorTolerance?: number };
export type ExtractedSilhouette = { width: number; height: number; path: string; occupiedPixels: number; method: "alpha" | "border-background" };

export function createForegroundMask(image: RasterImage, options: SilhouetteOptions = {}) {
  const { width, height, data } = image;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 2 || height < 2 || data.length !== width * height * 4) throw new Error("Invalid raster image.");
  const alphaThreshold = options.alphaThreshold ?? 16, tolerance = options.colorTolerance ?? 36;
  let transparent = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) transparent++;
  const mask = new Uint8Array(width * height);
  if (transparent > width * height * 0.001) {
    for (let p = 0; p < mask.length; p++) mask[p] = data[p * 4 + 3] >= alphaThreshold ? 1 : 0;
    return { mask, method: "alpha" as const };
  }
  const border: number[] = [];
  for (let x = 0; x < width; x++) border.push(x, (height - 1) * width + x);
  for (let y = 1; y < height - 1; y++) border.push(y * width, y * width + width - 1);
  const bg = [0,1,2].map(c => border.reduce((sum,p) => sum + data[p*4+c],0) / border.length);
  const matches = (p: number) => [0,1,2].every(c => Math.abs(data[p*4+c] - bg[c]) <= tolerance);
  const background = new Uint8Array(mask.length), queue = new Int32Array(mask.length);
  let head = 0, tail = 0;
  for (const p of border) if (!background[p] && matches(p)) { background[p]=1; queue[tail++]=p; }
  while (head < tail) {
    const p=queue[head++], x=p%width, y=Math.floor(p/width);
    const ns=[x>0?p-1:-1,x+1<width?p+1:-1,y>0?p-width:-1,y+1<height?p+width:-1];
    for (const n of ns) if(n>=0 && !background[n] && matches(n)){background[n]=1;queue[tail++]=n;}
  }
  for(let p=0;p<mask.length;p++) mask[p]=background[p]?0:1;
  return { mask, method: "border-background" as const };
}

export function traceMaskContour(mask: Uint8Array, width: number, height: number): string {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || mask.length !== width * height) {
    throw new Error("Mask dimensions do not match.");
  }
  type Edge = { x: number; y: number; dir: number; used: boolean };
  const edges: Edge[] = [];
  const filled = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height && mask[y * width + x] === 1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (filled(x, y)) {
    if (!filled(x, y - 1)) edges.push({ x, y, dir: 0, used: false });
    if (!filled(x + 1, y)) edges.push({ x: x + 1, y, dir: 1, used: false });
    if (!filled(x, y + 1)) edges.push({ x: x + 1, y: y + 1, dir: 2, used: false });
    if (!filled(x - 1, y)) edges.push({ x, y: y + 1, dir: 3, used: false });
  }
  if (!edges.length) throw new Error("No foreground silhouette detected.");
  const key = (x: number, y: number) => x + "," + y;
  const outgoing = new Map<string, Edge[]>();
  for (const edge of edges) {
    const k = key(edge.x, edge.y), list = outgoing.get(k) ?? [];
    list.push(edge);
    outgoing.set(k, list);
  }
  const paths: string[] = [];
  let usedCount = 0;
  while (usedCount < edges.length) {
    const start = edges.find(edge => !edge.used);
    if (!start) break;
    const points = [key(start.x, start.y)];
    let current = start, closed = false, guard = 0;
    while (guard++ <= edges.length + 1) {
      if (current.used) throw new Error("Contour tracing encountered a reused boundary edge.");
      current.used = true;
      usedCount++;
      const end = current.dir === 0 ? [current.x + 1, current.y]
        : current.dir === 1 ? [current.x, current.y + 1]
        : current.dir === 2 ? [current.x - 1, current.y]
        : [current.x, current.y - 1];
      if (end[0] === start.x && end[1] === start.y) {
        closed = true;
        break;
      }
      points.push(key(end[0], end[1]));
      const candidates = (outgoing.get(key(end[0], end[1])) ?? []).filter(edge => !edge.used);
      if (!candidates.length) throw new Error("Could not close detected silhouette contour.");
      const turnRank = (edge: Edge) => {
        const turn = (edge.dir - current.dir + 4) % 4;
        return turn === 1 ? 0 : turn === 0 ? 1 : turn === 3 ? 2 : 3;
      };
      current = [...candidates].sort((a, b) => turnRank(a) - turnRank(b))[0];
    }
    if (!closed) throw new Error("Contour tracing limit exceeded.");
    paths.push("M " + points.join(" L ") + " Z");
  }
  return paths.join(" ");
}

export function extractSilhouette(image:RasterImage,options:SilhouetteOptions={}):ExtractedSilhouette{
  const {mask,method}=createForegroundMask(image,options), occupiedPixels=mask.reduce((s,v)=>s+v,0);
  if(occupiedPixels<4) throw new Error("Detected silhouette is too small.");
  return {width:image.width,height:image.height,path:traceMaskContour(mask,image.width,image.height),occupiedPixels,method};
}
