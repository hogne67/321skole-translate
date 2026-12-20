import { DEFAULT_STOP_RADIUS, type GuideStop, type GuideWaypoint, type Point } from "./guide";
import { polygonIncludesPosition, polygonRing } from "./arrivalPolygon";

const METERS_PER_RADIAN = 6_371_008.8;
const RADIANS_PER_DEGREE = Math.PI / 180;

export type GuidePosition = Point & { accuracy: number };

export function stopRadius(stop: Pick<GuideStop, "radiusMeters">) {
  return stop.radiusMeters ?? DEFAULT_STOP_RADIUS;
}

export function distanceMeters(from: Point, to: Point) {
  const latitude = (to.lat - from.lat) * RADIANS_PER_DEGREE;
  const longitude = (to.lng - from.lng) * RADIANS_PER_DEGREE;
  const haversine = Math.sin(latitude / 2) ** 2 + Math.sin(longitude / 2) ** 2
    * Math.cos(from.lat * RADIANS_PER_DEGREE) * Math.cos(to.lat * RADIANS_PER_DEGREE);
  return METERS_PER_RADIAN * 2 * Math.asin(Math.sqrt(Math.min(1, haversine)));
}

export function nearestEnteredStop(stops: GuideStop[], position: GuidePosition) {
  if (!Number.isFinite(position.accuracy) || position.accuracy < 0) return null;
  let nearest: GuideStop | null = null;
  let nearestDistance = Infinity;
  for (const stop of stops) {
    if (!stop.point) continue;
    const distance = distanceMeters(stop.point, position);
    const entered = stop.arrivalPolygon ? polygonIncludesPosition(stop.arrivalPolygon, position, position.accuracy)
      : distance <= stopRadius(stop) && position.accuracy <= stopRadius(stop);
    if (entered && distance < nearestDistance) {
      nearest = stop;
      nearestDistance = distance;
    }
  }
  return nearest;
}

export function arrivalRing(stop: GuideStop) {
  if (!stop.point) return [];
  return stop.arrivalPolygon ? polygonRing(stop.arrivalPolygon) : radiusRing(stop.point, stopRadius(stop));
}

// Test each sample, not just the last position rendered by the map. A fast
// rehearsal tick can cross a whole circle. Overlapping notices can arrive together.
export function waypointEntries(items: GuideWaypoint[], position: GuidePosition, inside: Set<string>) {
  const entries: string[] = [];
  if (!Number.isFinite(position.accuracy) || position.accuracy < 0) return entries;
  for (const item of items) {
    const distance = distanceMeters(item.point, position);
    if (distance > item.radiusMeters && (position.accuracy <= item.radiusMeters || distance > item.radiusMeters + position.accuracy)) {
      inside.delete(item.id);
    } else if (distance <= item.radiusMeters && position.accuracy <= item.radiusMeters && !inside.has(item.id)) {
      inside.add(item.id);
      entries.push(item.id);
    }
  }
  return entries;
}

export function radiusRing(center: Point, meters: number) {
  const latitude = center.lat * RADIANS_PER_DEGREE;
  const angle = meters / METERS_PER_RADIAN;
  const ring = Array.from({ length: 48 }, (_, index) => {
    const bearing = index * Math.PI / 24;
    const edgeLat = Math.asin(Math.sin(latitude) * Math.cos(angle)
      + Math.cos(latitude) * Math.sin(angle) * Math.cos(bearing));
    const offset = Math.atan2(Math.sin(bearing) * Math.sin(angle) * Math.cos(latitude),
      Math.cos(angle) - Math.sin(latitude) * Math.sin(edgeLat));
    return [center.lng + offset / RADIANS_PER_DEGREE, edgeLat / RADIANS_PER_DEGREE];
  });
  return [...ring, ring[0]];
}
