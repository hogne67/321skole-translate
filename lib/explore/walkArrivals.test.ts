import assert from "node:assert/strict";
import test from "node:test";
import { emptyStop } from "./guide";
import { WalkArrivals } from "./walkArrivals";

const here = { lat: 62.7, lng: 7.1, accuracy: 2 };
const next = { ...here, lng: 7.11 };
const outside = { ...here, lat: 62.71 };
const stops = [
  { ...emptyStop("one"), point: here, radiusMeters: 5, audio: "sample" },
  { ...emptyStop("two"), point: next },
  emptyStop("unplaced"),
];

test("free-order arrival includes silent stops, excludes inaccurate fixes and counts each stop once", () => {
  const walk = new WalkArrivals();
  assert.equal(walk.enter(stops, outside), undefined);
  assert.deepEqual(walk.enter(stops, next), { stop: stops[1], first: true });
  assert.equal(walk.enter(stops, { ...here, accuracy: 12 }), undefined);
  assert.deepEqual(walk.enter(stops, here), { stop: stops[0], first: true });
  assert.equal(walk.enter(stops, { ...here, accuracy: 12 }), undefined);
  assert.equal(walk.enter(stops, here), undefined);
  assert.deepEqual(walk.enter(stops, next), { stop: stops[1], first: false });
});

test("only confirmed playback suppresses retry, including after GPS is turned off and back on", () => {
  const walk = new WalkArrivals();
  walk.markPlaying("one"); // manual preview before arrival
  assert.equal(walk.canPlay("one"), false);
  walk.enter(stops, here);
  assert.equal(walk.canPlay("one"), true);
  walk.enter(stops, outside); // left before the browser allowed playback
  assert.equal(walk.canPlay("one"), false);
  assert.equal(walk.enter(stops, here)?.first, false);
  assert.equal(walk.canPlay("one"), true);
  walk.markPlaying("one");
  walk.leave();
  assert.equal(walk.enter(stops, here)?.first, false);
  assert.equal(walk.canPlay("one"), false);
});

test("a new walk or a deliberate preview seek can play the same stops independently", () => {
  const preview = new WalkArrivals();
  const live = new WalkArrivals();
  for (const fix of [here, next]) {
    const arrival = preview.enter(stops, fix)!;
    preview.markPlaying(arrival.stop.id);
    assert.equal(live.enter(stops, fix)?.first, true);
    assert.equal(live.canPlay(arrival.stop.id), true);
  }
});
