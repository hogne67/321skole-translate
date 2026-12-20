import test from "node:test";
import assert from "node:assert/strict";
import { emptyGuide, emptyStop, moveGuideStop } from "./guide";
import { blankTaskText } from "./tasks";
import { posterGroups, tourBook } from "./tourBook";
import { parseTourFragment, tourShareFragment } from "./tourSharing";

const token = "7b4d0857-369f-4110-b458-ceda474cedec";

test("original tour QR links still work and post links keep the same sharing key", () => {
  assert.equal(tourShareFragment(token), token);
  assert.deepEqual(parseTourFragment(token), { token });
  for (const stopId of ["start", "P-022", "x".repeat(64), "ec395577-e7c8-4491-b10e-a59e264ed65d"]) {
    const link = new URL("https://example.test/nb/tur#" + tourShareFragment(token, stopId));
    assert.equal(link.pathname + link.search, "/nb/tur");
    assert.deepEqual(parseTourFragment(link.hash.slice(1)), { token, stopId });
  }
});

test("malformed stop links never silently open the whole tour", () => {
  for (const bad of ["", "/stop", "stop/", "x/y", "s 1", "a%2fb", "a#b", "a?b", "x".repeat(65)]) {
    assert.equal(parseTourFragment(token + "/" + bad), null);
    assert.throws(() => tourShareFragment(token, bad));
  }
  assert.equal(parseTourFragment("bogus/start"), null);
  assert.throws(() => tourShareFragment(token + "/start"));
});

test("posters keep the same QR destination when stops move, change name or span sheets", () => {
  const original = emptyGuide("nb");
  original.stops.push(emptyStop("second"));
  const link = tourShareFragment(token, "start");
  const moved = moveGuideStop(original, "start", 1);
  moved.stops[1] = {
    ...moved.stops[1], title: "New name",
    tasks: Array.from({ length: 4 }, (_, i) => ({
      ...blankTaskText(), id: "task-" + i, kind: "observe", response: "lines", prompt: "Se deg rundt.",
    })),
  };
  const poster = tourBook(moved, "nb", { format: "poster", includeText: true });
  const selected = parseTourFragment(link)?.stopId;
  assert.equal(poster.stops.findIndex(stop => stop.id === selected), 1);
  assert.equal(tourShareFragment(token, poster.stops[1].id), link);
  assert.notEqual(tourShareFragment(token, poster.stops[0].id), link);
  const sheets = poster.stops.flatMap(stop => posterGroups(stop.tasks ?? []).map(() => tourShareFragment(token, stop.id)));
  assert.deepEqual(sheets, [tourShareFragment(token, "second"), link, link]);
  const afterRemoval = moved.stops.filter(stop => stop.id !== "start");
  assert.equal(afterRemoval.find(stop => stop.id === selected), undefined);
});
