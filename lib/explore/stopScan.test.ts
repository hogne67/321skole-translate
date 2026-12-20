import test from "node:test";
import assert from "node:assert/strict";
import { readStopCode, withVisit } from "./stopScan";
import { tourShareFragment } from "./tourSharing";

const token = "11111111-1111-4111-8111-111111111111";
const origin = "https://321school.com";
const stops = [{ id: "start" }, { id: "Post-7" }];
const scan = (value: string) => readStopCode(value, origin, token, stops);
const code = origin + "/nb/tur#" + tourShareFragment(token, "Post-7");

test("printed codes use the stop ID across guide languages and reordering, even with no GPS pins", () => {
  for (const locale of ["en", "pt", "nb"]) {
    const url = code.replace("/nb/", "/" + locale + "/");
    assert.deepEqual(scan(url), { stopId: "Post-7" });
    assert.deepEqual(readStopCode(url, origin, token, [...stops].reverse()), { stopId: "Post-7" });
  }
  assert.deepEqual(scan(code.replace("Post-7", "start")), { stopId: "start" });
});

test("scanning refuses foreign tours, stale stops and non-post QR codes", () => {
  assert.deepEqual(scan(code.replace("11111111-", "22222222-")), { error: "other" });
  assert.deepEqual(scan(code.replace("Post-7", "removed")), { error: "missing" });
  for (const text of [
    "", "Post-7", "/nb/tur#" + token + "/start", origin + "/nb/tur#" + token, code + "/extra",
    code.replace("https:", "http:"), code.replace(origin, origin + ".example.com"),
    code.replace(origin, origin + "@example.com"), code.replace("/nb/", "/example/../nb/"),
    code.replace("tur#", "tur?x=1#"), code + "?x=1", code + "#", code + "%20", "x".repeat(1024),
  ]) assert.deepEqual(scan(text), { error: "invalid" });
});

test("a repeated scan or GPS arrival counts once and does not mutate previous visits", () => {
  const visited = withVisit(new Set(), "Post-7");
  assert.equal(withVisit(visited, "Post-7"), visited);
  assert.deepEqual([...withVisit(visited, "start")], ["Post-7", "start"]);
  assert.deepEqual([...visited], ["Post-7"]);
});
