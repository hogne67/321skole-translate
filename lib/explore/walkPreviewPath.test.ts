import assert from "node:assert/strict";
import test from "node:test";
import { distanceMeters, nearestEnteredStop } from "./arrival";
import { emptyGuide, emptyStop, type Guide, type Point } from "./guide";
import { walkingMeters } from "./walkingRoute";
import { buildWalkPreview, previewPoint, previewPositions } from "./walkPreviewPath";

const point = (lng: number, lat = 0) => ({ lng, lat });
const route = (points: (Point | null)[], walkingRoute?: string[]): Guide => ({
  ...emptyGuide("nb"), showRouteLine: true, walkingRoute,
  stops: points.map((p, i) => ({ ...emptyStop("s" + i), point: p })),
});
const here = (p: Point) => ({ ...p, accuracy: 0 });
const west = point(-.001);
const middle = point(0);
const east = point(.001);

test("no preview for incomplete, stationary, stale or malformed routes", () => {
  assert.equal(buildWalkPreview(route([])), null);
  assert.equal(buildWalkPreview(route([west])), null);
  assert.equal(buildWalkPreview(route([west, null, east])), null);
  assert.equal(buildWalkPreview(route([west, point(NaN)])), null);
  assert.equal(buildWalkPreview(route([middle, middle])), null);
  for (const legs of [[], ["bad"], ["??A?"], ["?n}@?g^", "?g^?g^"]]) {
    assert.equal(buildWalkPreview(route([west, east], legs)), null);
  }
});

test("straight lines retain the stops in order and clamp jumps to either end", () => {
  const path = buildWalkPreview(route([west, middle, middle, east]))!;
  assert.equal(path.walking, false);
  assert.deepEqual(path.stops.map(item => item.id), ["s0", "s1", "s2", "s3"]);
  assert.equal(path.stops[1].meters, path.stops[2].meters);
  assert.deepEqual(previewPoint(path, -5), here(west));
  assert.deepEqual(previewPoint(path, path.meters / 2), here(middle));
  assert.deepEqual(previewPoint(path, path.meters + 5), here(east));
  assert.deepEqual(previewPositions(path, 5, 0), []);
  assert.deepEqual(previewPositions(path, 4, 4), []);
});

test("walking follows the encoded turns, including between simulated ticks", () => {
  const start = point(7.154321, 62.737101);
  const turn = point(7.154321, 62.737989);
  const finish = point(7.157205, 62.737989);
  const legs = ["ykdtvBahtsLov@??gsD"];
  const path = buildWalkPreview(route([start, finish], legs))!;
  assert.equal(path.walking, true);
  assert.equal(path.meters, walkingMeters(legs));
  const offset = distanceMeters(start, turn);
  assert.deepEqual(previewPoint(path, offset), here(turn));
  const samples = previewPositions(path, offset - 2.2, offset + 1.7);
  assert.deepEqual(samples[0], previewPoint(path, offset - 2.2));
  assert.deepEqual(samples.at(-1), previewPoint(path, offset + 1.7));
  assert.ok(samples.some(p => p.lat === turn.lat && p.lng === turn.lng));
  assert.ok(samples.slice(1).every((p, i) => distanceMeters(p, samples[i]) <= 1));
});

test("a gap between snapped legs adds neither walking distance nor a false arrival", () => {
  const guide = route([west, middle, east], ["?n}@?g^", "?g^?g^"]);
  const path = buildWalkPreview(guide)!;
  assert.equal(path.meters, walkingMeters(guide.walkingRoute!));
  const at = path.stops[1].meters;
  const incoming = here(point(-.0005));
  const outgoing = here(point(.0005));
  assert.deepEqual(previewPoint(path, at), incoming);
  assert.deepEqual(previewPositions(path, at, at + .5).slice(0, 2), [incoming, outgoing]);
  const samples = previewPositions(path, at - .5, at + .5);
  assert.deepEqual(samples.slice(1, 3), [incoming, outgoing]);
  assert.ok(samples.every(p => nearestEnteredStop(guide.stops, p) === null));
});

test("accelerated playback samples inside a narrow polygon between the ticks", () => {
  const guide = route([west, middle, east], ["?n}@?w|A", "?g^?g^"]);
  guide.stops[1].arrivalPolygon = [
    point(-.00001, -.00001), point(.00001, -.00001), point(.00001, .00001), point(-.00001, .00001),
  ];
  const path = buildWalkPreview(guide)!;
  const at = distanceMeters(west, middle);
  const seen = previewPositions(path, at - 7, at + 6).map(p => nearestEnteredStop(guide.stops, p)?.id);
  assert.equal(seen[0], undefined);
  assert.equal(seen.at(-1), undefined);
  assert.ok(seen.includes("s1"));
});

test("both route types take the short path across the date line", () => {
  const a = point(179.999);
  const b = point(-179.999);
  for (const legs of [undefined, ["?opgivI?~apsmT"]]) {
    const path = buildWalkPreview(route([a, b], legs))!;
    assert.ok(path.meters > 220 && path.meters < 225);
    const samples = previewPositions(path, -1, path.meters + 1);
    assert.ok(samples.every(p => Math.abs(p.lng) >= 179.99 && Math.abs(p.lng) <= 180));
    assert.ok(samples.slice(1).every((p, i) => distanceMeters(p, samples[i]) <= 1));
  }
});
