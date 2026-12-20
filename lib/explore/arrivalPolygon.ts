import type { Point } from "./guide";

export const MAX_ZONE_CORNERS = 32;

type XY = readonly [number, number];

const metersPerDegree = Math.PI * 6_371_008.8 / 180;

function longitudeOffset(from: number, to: number) {
  return ((to - from + 540) % 360) - 180;
}

function project(origin: Point, point: Point): XY {
  return [
    longitudeOffset(origin.lng, point.lng) * metersPerDegree * Math.cos(origin.lat * Math.PI / 180),
    (point.lat - origin.lat) * metersPerDegree,
  ];
}

function cross(a: XY, b: XY, c: XY) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function onSegment(a: XY, b: XY, point: XY) {
  return Math.abs(cross(a, b, point)) < 1e-7
    && point[0] >= Math.min(a[0], b[0]) && point[0] <= Math.max(a[0], b[0])
    && point[1] >= Math.min(a[1], b[1]) && point[1] <= Math.max(a[1], b[1]);
}

export function segmentsIntersect(a: XY, b: XY, c: XY, d: XY) {
  return (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0)
    || onSegment(a, b, c) || onSegment(a, b, d) || onSegment(c, d, a) || onSegment(c, d, b);
}

export function validArrivalPolygon(points: Point[]) {
  if (points.length < 3 || points.length > MAX_ZONE_CORNERS
    || new Set(points.map(point => point.lng + "," + point.lat)).size !== points.length) return false;

  const vertices = points.map(point => project(points[0], point));
  let area = 0;
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i];
    const b = vertices[(i + 1) % vertices.length];
    area += a[0] * b[1] - b[0] * a[1];
    for (let j = i + 2; j < vertices.length; j++) {
      if (i === 0 && j === vertices.length - 1) continue;
      if (segmentsIntersect(a, b, vertices[j], vertices[(j + 1) % vertices.length])) return false;
    }
  }
  return Math.abs(area) > 1;
}

export function polygonIncludesPosition(polygon: Point[], point: Point, accuracy: number) {
  const origin = polygon[0];
  const [positionX, positionY] = project(origin, point);
  const vertices = polygon.map(vertex => {
    const [x, y] = project(origin, vertex);
    return [x - positionX, y - positionY] as const;
  });
  let inside = false;
  let nearestEdge = Infinity;
  for (let i = 0; i < vertices.length; i++) {
    const [x, y] = vertices[i];
    const [nextX, nextY] = vertices[(i + 1) % vertices.length];
    const dx = nextX - x;
    const dy = nextY - y;
    if ((y > 0) !== (nextY > 0) && x - y * dx / dy > 0) inside = !inside;
    const t = Math.max(0, Math.min(1, -(x * dx + y * dy) / (dx * dx + dy * dy)));
    nearestEdge = Math.min(nearestEdge, Math.hypot(x + t * dx, y + t * dy));
  }
  return nearestEdge >= accuracy && (inside || nearestEdge < 1e-7);
}

export function polygonRing(polygon: Point[]) {
  const reference = polygon[0].lng;
  const ring = polygon.map(point => [reference + longitudeOffset(reference, point.lng), point.lat]);
  return [...ring, ring[0]];
}
