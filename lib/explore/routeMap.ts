import type { GuideStop } from "./guide";

export function routeSegments(stops: GuideStop[]): [number, number][][] {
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
