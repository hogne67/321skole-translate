import assert from "node:assert/strict";
import test from "node:test";
import { emptyGuide, emptyStop, type GuideStop, type GuideWaypoint } from "./guide";
import { routeMapChecks } from "./routeMapChecks";
import { readWalkingRoute } from "./walkingRoute";

// Millionths of a degree near the equator. 500 units is about 56 m.
const point = (x: number, y = 0) => ({ lng: x / 1e6, lat: y / 1e6 });
const box = (left: number, bottom: number, right: number, top: number) =>
  [point(left, bottom), point(right, bottom), point(right, top), point(left, top)];
const stop = (id: string, x: number, y = 0): GuideStop => ({ ...emptyStop(id), point: point(x, y) });

function check(stops: GuideStop[], legs?: string[]) {
  const guide = { ...emptyGuide("nb"), stops, showRouteLine: true as const };
  if (!legs) return routeMapChecks(guide);
  return routeMapChecks({ ...guide, walkingRoute: readWalkingRoute(legs, stops.map(s => s.point)) });
}

test("overlaps include non-neighbours once, skip unplaced stops and respect individual radii", () => {
  const stops = [stop("a", 0), emptyStop("empty"), stop("b", 500), stop("c", -600)];
  assert.deepEqual(check(stops), { overlaps: [["a", "b"]], missed: [], missedWaypoints: [] });
  stops[0].radiusMeters = 40;
  assert.deepEqual(check(stops, []), { overlaps: [["a", "b"], ["a", "c"]], missed: [], missedWaypoints: [] });
});

test("a circle can touch a polygon edge without touching a vertex, or contain either zone", () => {
  const large = { ...stop("box", 0), arrivalPolygon: box(-500, -500, 500, 500) };
  const small = { ...stop("box", 0), arrivalPolygon: box(-20, -20, 20, 20) };
  assert.deepEqual(check([stop("edge", -700), large]).overlaps, [["edge", "box"]]);
  assert.deepEqual(check([stop("far", -800), large]).overlaps, []);
  assert.deepEqual(check([large, stop("center", 0)]).overlaps, [["box", "center"]]);
  assert.deepEqual(check([small, stop("center", 0)]).overlaps, [["box", "center"]]);
});

test("polygon checks cover containment, crossing, shared edges and separate zones with identical pins", () => {
  const a = { ...stop("a", 0), arrivalPolygon: box(-100, -500, 100, 500) };
  const b = { ...stop("b", 0), arrivalPolygon: box(-500, -100, 500, 100) };
  assert.deepEqual(check([a, b]).overlaps, [["a", "b"]]);
  b.arrivalPolygon = box(-20, -20, 20, 20);
  assert.deepEqual(check([a, b]).overlaps, [["a", "b"]]);
  assert.deepEqual(check([b, a]).overlaps, [["b", "a"]]);
  b.arrivalPolygon = box(100, -100, 500, 100);
  assert.deepEqual(check([a, b]).overlaps, [["a", "b"]]);
  b.arrivalPolygon = box(101, -100, 500, 100);
  assert.deepEqual(check([a, b]).overlaps, []);
});

const west = stop("west", -1000);
const middle = stop("middle", 0);
const east = stop("east", 1000);
// Polyline6 along latitude zero. Each endpoint near the middle pin is at x = ±500.
const shortIn = "?n}@?g^"; // -1000 to -500
const longIn = "?n}@?w|A"; // -1000 to +500
const shortOut = "?g^?g^"; // +500 to +1000
const longOut = "?f^?w|A"; // -500 to +1000

test("waypoint zones use their own radius and can touch any leg but not the gap between them", () => {
  const marker = (id: string, x: number, y = 0): GuideWaypoint => ({
    id, kind: "underpass", point: point(x, y), radiusMeters: 5, note: "",
  });
  const waypoints = [marker("gap", 0), marker("near", -750, 44), marker("far", 750, 46), marker("end", 1000)];
  const guide = { ...emptyGuide("nb"), stops: [west, middle, east], waypoints, showRouteLine: true as const };
  const walkingRoute = [shortIn, shortOut];
  assert.deepEqual(routeMapChecks({ ...guide, walkingRoute }), {
    overlaps: [], missed: ["middle"], missedWaypoints: ["gap", "far"],
  });
  waypoints[2].radiusMeters = 6;
  assert.deepEqual(routeMapChecks({ ...guide, walkingRoute: [longIn, shortOut] }).missedWaypoints, []);
  assert.deepEqual(routeMapChecks(guide).missedWaypoints, []);
  assert.deepEqual(routeMapChecks({ ...guide, walkingRoute: [] }).missedWaypoints, []);
});

test("either adjacent leg can visit a circle between vertices, but a gap is not a path", () => {
  const stops = [west, middle, east];
  assert.deepEqual(check(stops, [shortIn, shortOut]).missed, ["middle"]);
  assert.deepEqual(check(stops, [longIn, shortOut]).missed, []);
  assert.deepEqual(check(stops, [shortIn, longOut]).missed, []);
  assert.deepEqual(check([west, { ...middle, radiusMeters: 60 }, east], [shortIn, shortOut]).missed, []);
  assert.deepEqual(check([stop("start", -500), stop("finish", 500)], ["?f^?g^"]).missed, ["finish"]);
});

test("a crossing earlier in the tour does not count as the intended visit", () => {
  const checks = check([west, east, middle, stop("last", -1000)], ["?n}@?_|B", "?o}@?f^", "?f^?f^"]);
  assert.deepEqual(checks.missed, ["middle"]);
});

test("leg checks follow polygon edges and interiors, independent of distance to the pin", () => {
  const zone = { ...middle, arrivalPolygon: box(-100, -100, 100, 100) };
  const stops = [west, zone, east];
  assert.deepEqual(check(stops, [shortIn, shortOut]).missed, ["middle"]);
  assert.deepEqual(check(stops, [longIn, shortOut]).missed, []);
  zone.arrivalPolygon = box(-100, 0, 100, 100);
  assert.deepEqual(check(stops, [longIn, shortOut]).missed, []);
  zone.arrivalPolygon = box(-100, 1, 100, 100);
  assert.deepEqual(check(stops, [longIn, shortOut]).missed, ["middle"]);
  zone.arrivalPolygon = box(-1100, -100, 1100, 100);
  assert.deepEqual(check(stops, [shortIn, shortOut]).missed, []);
});

test("a date-line crossing stays local for polygons, circles and walking legs", () => {
  const date = { ...stop("date", 179999500), arrivalPolygon: [
    point(179999800, -200), point(-179999800, -200), point(-179999800, 200), point(179999800, 200),
  ] };
  assert.deepEqual(check([date, stop("near", -179999900), stop("far", 0)]).overlaps, [["date", "near"]]);
  assert.deepEqual(check([date, stop("other", -179999000)], ["?opgivI?~apsmT"]).missed, []);
});
