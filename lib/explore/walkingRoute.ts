import { distanceMeters } from "./arrival";
import type { Point } from "./guide";

const MAX_ROUTE_CHARACTERS = 30_000;
const MAX_LEG_POINTS = 10_000;
export const MAX_WALKING_METERS = 50_000;
const MAX_SNAP_METERS = 80;
const PRECISION = 1_000_000;

type Coordinate = [lng: number, lat: number];

/** Polyline6 stores signed latitude and longitude deltas in millionths of a degree. */
export function decodeWalkingLeg(shape: string): Coordinate[] {
  if (typeof shape !== "string" || shape.length > MAX_ROUTE_CHARACTERS) throw new Error("Invalid walking leg");
  let cursor = 0;
  function delta() {
    // Even a 360-degree change fits in six groups of five bits.
    let value = 0;
    for (let shift = 0; shift < 30 && cursor < shape.length; shift += 5) {
      const group = shape.charCodeAt(cursor++) - 63;
      if (group < 0 || group > 63 || (shift > 0 && group === 0)) break;
      value |= (group & 31) << shift;
      if (group < 32) return (value >>> 1) ^ -(value & 1);
    }
    throw new Error("Invalid walking leg");
  }

  let lat = 0;
  let lng = 0;
  const path: Coordinate[] = [];
  while (cursor < shape.length) {
    lat += delta();
    lng += delta();
    if (path.length >= MAX_LEG_POINTS || Math.abs(lat) > 85 * PRECISION || Math.abs(lng) > 180 * PRECISION) {
      throw new Error("Invalid walking leg");
    }
    path.push([lng / PRECISION, lat / PRECISION]);
  }
  if (path.length < 2) throw new Error("Invalid walking leg");
  return path;
}

function point([lng, lat]: Coordinate): Point {
  return { lng, lat };
}

function legMeters(path: Coordinate[]) {
  let meters = 0;
  for (let i = 1; i < path.length; i++) meters += distanceMeters(point(path[i - 1]), point(path[i]));
  return meters;
}

export function walkingMeters(legs: string[]): number {
  return legs.reduce((sum, shape) => sum + legMeters(decodeWalkingLeg(shape)), 0);
}

export function walkingDistanceText(meters: number, locale: string) {
  return Math.round(meters) < 1000 ? Math.max(1, Math.round(meters)) + " m"
    : (meters / 1000).toLocaleString(locale, { maximumFractionDigits: 1 }) + " km";
}

function nearStop(stop: Point | null, endpoint: Coordinate) {
  return stop && Math.abs(stop.lat) <= 85 && Math.abs(stop.lng) <= 180
    && distanceMeters(stop, point(endpoint)) <= MAX_SNAP_METERS;
}

/** An empty array means walking mode is selected but needs a fresh calculation. */
export function readWalkingRoute(value: unknown, points: (Point | null)[]): string[] {
  if (!Array.isArray(value)) throw new Error("Invalid walking route");
  if (!value.length) return [];
  if (value.length !== points.length - 1) throw new Error("Invalid walking route");
  const legs: string[] = [];
  let characters = 0;
  let meters = 0;
  for (let i = 0; i < value.length; i++) {
    const shape = value[i];
    if (typeof shape !== "string" || characters + shape.length > MAX_ROUTE_CHARACTERS) {
      throw new Error("Invalid walking route");
    }
    characters += shape.length;
    const path = decodeWalkingLeg(shape);
    if (!nearStop(points[i], path[0]) || !nearStop(points[i + 1], path[path.length - 1])) {
      throw new Error("Invalid walking route endpoints");
    }
    const length = legMeters(path);
    meters += length;
    if (length === 0 || meters > MAX_WALKING_METERS) throw new Error("Invalid walking route length");
    legs.push(shape);
  }
  return legs;
}
