import type { MultiPolygon } from "./figuralGeometry";

export type MotifTransform = { x: number; y: number; scale: number; rotation: number };

/** Transform one motif around its own bounding-box center, preserving polygon/ring topology. */
export function transformMotifGeometry(geometry: MultiPolygon, transform: MotifTransform): MultiPolygon {
  const points = geometry.flatMap(polygon => polygon.flatMap(ring => ring));
  if (!points.length) return geometry;
  const cx = (Math.min(...points.map(point => point[0])) + Math.max(...points.map(point => point[0]))) / 2;
  const cy = (Math.min(...points.map(point => point[1])) + Math.max(...points.map(point => point[1]))) / 2;
  const radians = transform.rotation * Math.PI / 180;
  const cos = Math.cos(radians), sin = Math.sin(radians);
  return geometry.map(polygon => polygon.map(ring => ring.map(([x, y]) => {
    const sx = (x - cx) * transform.scale, sy = (y - cy) * transform.scale;
    return [cx + transform.x + sx * cos - sy * sin, cy + transform.y + sx * sin + sy * cos] as [number, number];
  })));
}
