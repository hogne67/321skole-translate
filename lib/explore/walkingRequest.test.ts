import assert from "node:assert/strict";
import test from "node:test";
import { MAX_STOPS } from "./guide";
import { pedestrianRequest, pedestrianResult, walkingPoints } from "./walkingRequest";

const points = [{ lat: 62.737101, lng: 7.154321 }, { lat: 62.737989, lng: 7.157205 }];
const shape = "ykdtvBahtsLov@??gsD";

test("only an ordered list of map pins can be sent to the pedestrian router", () => {
  assert.deepEqual(walkingPoints({ points }), points);
  for (const input of [
    null, { points: [] }, { points: [points[0]] }, { points, text: "script" },
    { points: [null, points[1]] }, { points: [points[0], points[0]] },
    { points: [{ ...points[0], id: "name" }, points[1]] },
    { points: [points[0], { lat: 59, lng: 10 }] },
    { points: Array.from({ length: MAX_STOPS + 1 }, (_, i) => points[i % 2]) },
  ]) assert.equal(walkingPoints(input), null);
  const result = pedestrianRequest(points);
  assert.equal(result.costing, "pedestrian");
  assert.deepEqual(result.locations.map(({ lat, lon, type }) => [lat, lon, type]),
    points.map(p => [p.lat, p.lng, "break"]));
});

test("only complete, walkable route shapes are kept, never route instructions or ferries", () => {
  const trip = { legs: [{ shape, maneuvers: ["test"] }] };
  assert.deepEqual(pedestrianResult({ trip }, points), [shape]);
  assert.equal(pedestrianResult({ trip }, [...points].reverse()), null);
  for (const value of [null, { trip: {} }, { trip: { legs: [] } }, { trip: { legs: [null] } },
    { trip: { legs: [{ shape, summary: { has_ferry: true } }] } }]) {
    assert.equal(pedestrianResult(value, points), null);
  }
});
