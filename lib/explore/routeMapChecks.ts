import { distanceMeters, stopRadius } from "./arrival";
import { polygonIncludesPosition, polygonRing, segmentsIntersect } from "./arrivalPolygon";
import type { Guide, GuideStop, GuideWaypoint, Point } from "./guide";
import { routeSegments } from "./routeMap";

type Placed = GuideStop & { point: Point };

// Rings and walking legs already unwrap at the date line. Shift the entire path
// to the zone's copy of the world, so a distant edge cannot cut across the map.
function touchesZone(stop: Pick<Placed, "point" | "arrivalPolygon" | "radiusMeters">, path?: number[][]) {
  if (!path?.length) return false;
  const polygon = stop.arrivalPolygon;
  const center = polygon?.[0] ?? stop.point;
  const shift = 360 * Math.round((center.lng - path[0][0]) / 360);
  if (polygon) {
    if (polygonIncludesPosition(polygon, { lng: path[0][0], lat: path[0][1] }, 0)) return true;
    // Both pins and walking legs use six decimals. Work in integer units to
    // preserve touches and collinear edges, including the ring's closing edge.
    const xy = ([lng, lat]: number[], offset: number) =>
      [Math.round((lng + offset) * 1e6), Math.round(lat * 1e6)] as const;
    const ring = polygonRing(polygon).map(p => xy(p, 0));
    let a = xy(path[0], shift);
    for (let i = 1; i < path.length; i++) {
      const b = xy(path[i], shift);
      for (let j = 1; j < ring.length; j++) {
        if (segmentsIntersect(a, b, ring[j - 1], ring[j])) return true;
      }
      a = b;
    }
    return false;
  }

  // Project onto each segment at the stop's latitude, then check the closest
  // point with the same distance and radius as automatic playback.
  const scale = Math.cos(center.lat * Math.PI / 180);
  const radius = stopRadius(stop);
  for (let i = 1; i < path.length; i++) {
    const [lng, lat] = path[i - 1];
    const dx = (path[i][0] - lng) * scale;
    const dy = path[i][1] - lat;
    const length2 = dx * dx + dy * dy;
    const dot = (center.lng - lng - shift) * scale * dx + (center.lat - lat) * dy;
    const t = length2 ? Math.max(0, Math.min(1, dot / length2)) : 0;
    const closest = { lng: lng + shift + t * (path[i][0] - lng), lat: lat + t * dy };
    if (distanceMeters(center, closest) <= radius) return true;
  }
  return false;
}

// A waypoint is not tied to a stop or a leg. Keep snapped legs separate so
// a gap between them never counts as a visit.
export function waypointTouchesRoute(item: GuideWaypoint, legs: number[][][]) {
  return legs.some(leg => touchesZone(item, leg));
}

function zonesOverlap(a: Placed, b: Placed): boolean {
  if (a.arrivalPolygon) {
    // One zone may be entirely inside the other without their edges crossing.
    return polygonIncludesPosition(a.arrivalPolygon, b.arrivalPolygon?.[0] ?? b.point, 0)
      || touchesZone(b, polygonRing(a.arrivalPolygon));
  }
  if (b.arrivalPolygon) return zonesOverlap(b, a);
  return distanceMeters(a.point, b.point) <= stopRadius(a) + stopRadius(b);
}

export function routeMapChecks(guide: Guide) {
  const overlaps: [string, string][] = [];
  const missed: string[] = [];
  const placed = guide.stops.filter((stop): stop is Placed => stop.point !== null);
  const legs = guide.walkingRoute?.length && placed.length === guide.stops.length
    && guide.walkingRoute.length === placed.length - 1 ? routeSegments(placed, guide.walkingRoute) : [];
  for (let i = 0; i < placed.length; i++) {
    const stop = placed[i];
    for (let j = i + 1; j < placed.length; j++) {
      if (zonesOverlap(stop, placed[j])) overlaps.push([stop.id, placed[j].id]);
    }
    // Check the two actual adjacent legs separately. Their endpoints need not
    // coincide, and a crossing elsewhere in the tour is not a visit in order.
    if (legs.length && !touchesZone(stop, legs[i - 1]) && !touchesZone(stop, legs[i])) {
      missed.push(stop.id);
    }
  }
  const missedWaypoints = legs.length && guide.waypoints
    ? guide.waypoints.filter(item => !waypointTouchesRoute(item, legs)).map(item => item.id)
    : [];
  return { overlaps, missed, missedWaypoints };
}
