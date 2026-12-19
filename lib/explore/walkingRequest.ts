import { checkedPoint, MAX_STOPS, type Point } from "./guide";
import { distanceMeters } from "./arrival";
import { MAX_WALKING_METERS, readWalkingRoute } from "./walkingRoute";

export function walkingPoints(input: unknown): Point[] | null {
  if (!input || typeof input !== "object" || !("points" in input) || Object.keys(input).length !== 1) return null;
  const { points } = input;
  if (!Array.isArray(points) || points.length < 2 || points.length > MAX_STOPS) return null;
  const result: Point[] = [];
  let distance = 0;
  for (const item of points) {
    if (!item || typeof item !== "object" || Object.keys(item).length !== 2) return null;
    const point = checkedPoint(item.lat, item.lng);
    if (!point) return null;
    const last = result.at(-1);
    if (last) {
      const meters = distanceMeters(last, point);
      if (meters < 1) return null;
      distance += meters;
    }
    if (distance > MAX_WALKING_METERS) return null;
    result.push(point);
  }
  return result;
}

export function pedestrianRequest(points: Point[]) {
  return {
    locations: points.map(({ lat, lng }) => ({
      lat, lon: lng, type: "break", search_cutoff: 80, search_filter: { exclude_ferry: true },
    })),
    costing: "pedestrian",
    costing_options: { pedestrian: { use_ferry: 0 } },
    directions_type: "none",
    shape_format: "polyline6",
  };
}

export function pedestrianResult(input: unknown, points: Point[]) {
  if (!input || typeof input !== "object" || !("trip" in input)) return null;
  const trip = input.trip;
  if (!trip || typeof trip !== "object" || !("legs" in trip) || !Array.isArray(trip.legs) ||
      trip.legs.length !== points.length - 1 || trip.legs.some(leg => leg?.summary?.has_ferry)) return null;
  try {
    return readWalkingRoute(trip.legs.map(leg => leg?.shape), points);
  } catch {
    return null;
  }
}
