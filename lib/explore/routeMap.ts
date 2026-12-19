import type { Guide, GuideStop } from "./guide";
import { decodeWalkingLeg } from "./walkingRoute";

export function sameRoutePoints(before: GuideStop[], after: GuideStop[]) {
  return before.length === after.length && before.every(({ id, point }, i) =>
    id === after[i].id && point?.lat === after[i].point?.lat && point?.lng === after[i].point?.lng);
}

// Pins and stop order define a walking route. Text, audio and arrival areas do not.
export function reconcileRouteLine(before: Guide, after: Guide): Guide {
  if (after.walkingRoute?.length && after.walkingRoute === before.walkingRoute &&
      before.stops !== after.stops && !sameRoutePoints(before.stops, after.stops)) {
    return { ...after, walkingRoute: [] };
  }
  return after;
}

export function routeSegments(stops: GuideStop[], walkingRoute?: string[]): [number, number][][] {
  if (walkingRoute) return walkingRoute.map(shape => {
    const points = decodeWalkingLeg(shape);
    for (let i = 1; i < points.length; i++) {
      points[i][0] += 360 * Math.round((points[i - 1][0] - points[i][0]) / 360);
    }
    return points;
  });
  const segments: [number, number][][] = [];
  for (let index = 1; index < stops.length; index++) {
    const from = stops[index - 1].point;
    const to = stops[index].point;
    if (!from || !to) continue;

    const wrappedLongitude = to.lng + 360 * Math.round((from.lng - to.lng) / 360);
    segments.push([[from.lng, from.lat], [wrappedLongitude, to.lat]]);
  }
  return segments;
}
