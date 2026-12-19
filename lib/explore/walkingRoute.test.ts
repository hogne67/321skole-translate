import assert from "node:assert/strict";
import test from "node:test";
import { decodeWalkingLeg, readWalkingRoute, walkingMeters } from "./walkingRoute";

// Two synthetic polyline6 legs with turns and a shared endpoint.
const start = { lat: 62.737101, lng: 7.154321 };
const middle = { lat: 62.737989, lng: 7.157205 };
const end = { lat: 62.7367, lng: 7.1599 };
const first = "ykdtvBahtsLov@??gsD";
const second = "icftvBi|ysLtJgw@zcAeoB";

test("polyline6 decodes both signs in map order and measures along the paths", () => {
  assert.deepEqual(decodeWalkingLeg(first), [[7.154321, 62.737101], [7.154321, 62.737989], [7.157205, 62.737989]]);
  assert.deepEqual(decodeWalkingLeg(second), [[7.157205, 62.737989], [7.158105, 62.737802], [7.1599, 62.7367]]);
  const route = readWalkingRoute([first, second], [start, middle, end]);
  assert.deepEqual(route, [first, second]);
  assert.ok(Math.abs(walkingMeters(route) - 448.86) < 0.01);
});

test("pending walking mode needs no pins and differs from an empty or missing leg", () => {
  assert.deepEqual(readWalkingRoute([], [null, null]), []);
  assert.equal(walkingMeters([]), 0);
  for (const value of [null, false, first, {}, [false], [""], [first, second]]) {
    assert.throws(() => readWalkingRoute(value, [start, middle]), /walking/);
  }
  assert.throws(() => readWalkingRoute([first], [start, middle, end]), /walking/);
  assert.throws(() => readWalkingRoute(["????"], [{ lat: 0, lng: 0 }, { lat: 0, lng: 0 }]), /length/);
});

test("each leg must match its own pins in order, allowing small offsets to nearby paths", () => {
  const nearby = { ...middle, lat: middle.lat + 0.0007 };
  const tooFar = { ...middle, lat: middle.lat + 0.0008 };
  assert.deepEqual(readWalkingRoute([first, second], [start, nearby, end]), [first, second]);
  assert.throws(() => readWalkingRoute([first, second], [start, null, end]), /endpoints/);
  assert.throws(() => readWalkingRoute([first], [middle, start]), /endpoints/);
  assert.throws(() => readWalkingRoute([first], [start, tooFar]), /endpoints/);
  assert.throws(() => readWalkingRoute([second], [tooFar, end]), /endpoints/);
  assert.throws(() => readWalkingRoute([first], [start, { ...middle, lng: NaN }]), /endpoints/);
});

test("rejects malformed, truncated, oversized and out-of-bounds geometry", () => {
  for (const shape of ["", "??", "???", "???_", "???_?", "???~~~~~~A", "??? ", "???å",
    "as~baD?@?", "?`oiivI?A", "???A" + "??".repeat(10_000), "?".repeat(30_001)]) {
    assert.throws(() => decodeWalkingLeg(shape), /walking leg/);
  }
});

test("character and walking distance limits apply to the whole tour", () => {
  const origin = { lat: 0, lng: 0 };
  const north = { lat: 0.25, lng: 0 };
  const out = "??_hgN?";
  const back = "_hgN?~ggN?";
  assert.deepEqual(readWalkingRoute([out], [origin, north]), [out]);
  assert.throws(() => readWalkingRoute([out, back], [origin, north, origin]), /length/);
  const padded = "???A?@" + "??".repeat(7497);
  assert.equal(padded.length, 15_000);
  assert.equal(readWalkingRoute([padded, padded], [origin, origin, origin]).length, 2);
  assert.throws(() => readWalkingRoute([padded, padded + "??"], [origin, origin, origin]), /walking route/);
});
