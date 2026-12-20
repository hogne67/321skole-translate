import { distanceMeters, type GuidePosition } from "./arrival";
import { checkedPoint, type Guide, type Point } from "./guide";
import { routeSegments } from "./routeMap";
import { readWalkingRoute } from "./walkingRoute";

type Segment = { from: Point; to: Point; start: number; end: number };
export type WalkPreviewPath = {
  walking: boolean;
  meters: number;
  stops: { id: string; meters: number }[];
  segments: Segment[];
};

// Keep the actual snapped endpoints. Consecutive walking legs can end and
// start on different paths beside a pin, with no walkable line between them.
export function buildWalkPreview({ stops, walkingRoute }: Guide): WalkPreviewPath | null {
  if (stops.length < 2 || stops.some(({ point }) => !point || !checkedPoint(point.lat, point.lng))
    || walkingRoute?.length === 0) return null;
  let legs;
  try {
    if (walkingRoute) readWalkingRoute(walkingRoute, stops.map(stop => stop.point));
    legs = routeSegments(stops, walkingRoute);
  } catch {
    return null;
  }

  const segments: Segment[] = [];
  const marks = [{ id: stops[0].id, meters: 0 }];
  let meters = 0;
  for (const [i, leg] of legs.entries()) {
    let from = { lng: leg[0][0], lat: leg[0][1] };
    for (let j = 1; j < leg.length; j++) {
      const to = { lng: leg[j][0], lat: leg[j][1] };
      const end = meters + distanceMeters(from, to);
      if (end > meters) segments.push({ from, to, start: meters, end });
      meters = end;
      from = to;
    }
    marks.push({ id: stops[i + 1].id, meters });
  }
  return meters > 0 ? { walking: !!walkingRoute, meters, stops: marks, segments } : null;
}

function clamp(path: WalkPreviewPath, meters: number) {
  return meters > 0 ? Math.min(meters, path.meters) : 0;
}

// At a leg boundary choose the end of the incoming leg.
function segmentAt(segments: Segment[], meters: number) {
  let low = 0;
  let high = segments.length - 1;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (segments[mid].end < meters) low = mid + 1;
    else high = mid;
  }
  return low;
}

function position({ start, end, from, to }: Segment, meters: number): GuidePosition {
  const fraction = (meters - start) / (end - start);
  // routeSegments unwraps longitudes across the date line. Wrap after interpolation.
  const lng = meters === end ? to.lng : from.lng + (to.lng - from.lng) * fraction;
  const lat = meters === end ? to.lat : from.lat + (to.lat - from.lat) * fraction;
  return { lng: lng > 180 ? lng - 360 : lng < -180 ? lng + 360 : lng, lat, accuracy: 0 };
}

export function previewPoint(path: WalkPreviewPath, meters: number): GuidePosition {
  const at = clamp(path, meters);
  return position(path.segments[segmentAt(path.segments, at)], at);
}

const metersPerDegree = distanceMeters({ lat: 0, lng: 0 }, { lat: 1, lng: 0 });

// Sample just the current tick, at most a metre apart, including every turn.
// A manual seek uses previewPoint instead, without visiting skipped stops.
export function previewPositions(path: WalkPreviewPath, from: number, to: number): GuidePosition[] {
  const start = clamp(path, from);
  const end = clamp(path, to);
  if (end <= start) return [];
  const positions: GuidePosition[] = [];
  for (let i = segmentAt(path.segments, start); i < path.segments.length; i++) {
    const segment = path.segments[i];
    const left = Math.max(start, segment.start);
    const right = Math.min(end, segment.end);
    const a = position(segment, left);
    const previous = positions.at(-1);
    if (!previous || a.lng !== previous.lng || a.lat !== previous.lat) positions.push(a);
    const b = position(segment, right);
    // Use the greatest longitude scale on this short slice, including
    // high-latitude straight lines whose map length exceeds the great circle.
    const latitude = a.lat * b.lat <= 0 ? 0 : Math.min(Math.abs(a.lat), Math.abs(b.lat));
    const deltaLng = (segment.to.lng - segment.from.lng) * (right - left) / (segment.end - segment.start);
    const steps = Math.ceil(metersPerDegree * Math.hypot(b.lat - a.lat, deltaLng * Math.cos(latitude * Math.PI / 180)));
    for (let j = 1; j < steps; j++) positions.push(position(segment, left + (right - left) * j / steps));
    if (right > left) positions.push(b);
    if (right === end) break;
  }
  return positions;
}
