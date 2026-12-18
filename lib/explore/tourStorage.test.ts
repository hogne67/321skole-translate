import assert from "node:assert/strict";
import test from "node:test";
import lifecycle from "../../docs/prosjekt/turbygger-midlertidige-deler.json";
import { tourStoragePaths } from "./tourStorage";

test("the lifecycle rule targets only temporary tour parts and isolates simultaneous uploads", () => {
  assert.equal(lifecycle.rule.length, 1);
  const [{ action, condition }] = lifecycle.rule;
  assert.equal(action.type, "Delete");
  assert.equal(condition.age, 1);
  const matches = (name: string) => condition.matchesPrefix.some(p => name.startsWith(p))
    && condition.matchesSuffix.some(s => name.endsWith(s));
  const a = tourStoragePaths("teacher", "tour");
  const b = tourStoragePaths("other", "tour");
  assert.ok(matches(a.pending("first", 0)));
  assert.notEqual(a.pending("first", 0), a.pending("second", 0));
  assert.notEqual(a.pending("first", 0), b.pending("first", 0));
  for (const name of [a.saved("revision"), b.saved("revision"), "spaces/example.part",
    "outdoor-tours/owner/tour/example.part", "outdoor-tour-pending-v1/owner/guide.json"]) {
    assert.equal(matches(name), false);
  }
});
