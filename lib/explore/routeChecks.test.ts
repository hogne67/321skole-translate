import assert from "node:assert/strict";
import test from "node:test";
import { emptyGuide, emptyStop, moveGuideStop, type Guide, type GuideStop } from "./guide";
import { updatePostTranslation } from "./localization";
import { markReviews, reconcileReviews } from "./reviews";
import { routeChecks } from "./routeChecks";
import { blankTaskText } from "./tasks";

const clearMap = { overlaps: [], missed: [], missedWaypoints: [] };
const stop = (id: string): GuideStop => ({ ...emptyStop(id), title: id, text: "Se!", point: { lat: 62, lng: 7 } });
const route = (...stops: GuideStop[]): Guide => ({
  ...emptyGuide("nb"), title: "Turen", translations: { en: { title: "The tour", description: "" } }, stops,
});

test("map checks group unplaced stops by current order and link each to its stable ID", () => {
  const guide = route({ ...stop("pier"), point: null }, stop("park"), { ...stop("hill"), point: null });
  guide.walkingRoute = [];
  const moved = moveGuideStop(guide, "hill", 0);
  const checks = routeChecks(moved, "nb", {}, clearMap);
  assert.equal(checks.positions, 1);
  assert.deepEqual(checks.findings, [
    { reason: "recalculate", links: [{ tab: "map", language: "nb" }] },
    { reason: "position", links: [
      { id: "hill", tab: "map", language: "nb" }, { id: "pier", tab: "map", language: "nb" },
    ] },
  ]);
});

test("an unsolvable ending links to its own tab even when all tasks are complete", () => {
  const guide = route({ ...stop("pier"), clue: "Spørsmål" });
  guide.rebus = { kind: "word", solution: "Ø", text: "", clues: [] };
  assert.deepEqual(routeChecks(guide, "nb", {}, clearMap).findings, [
    { reason: "unfinishedRebus", links: [{ tab: "ending", language: "nb" }] },
  ]);
  guide.rebus.clues.push({ stopId: "pier", taskId: "legacy", symbol: "Ø", when: "answered" });
  assert.deepEqual(routeChecks(guide, "nb", {}, clearMap).findings, []);
});

test("a missed zone and two overlapping pairs have independent map links", () => {
  const guide = route(stop("pier"), stop("park"), stop("hill"));
  const map = (id: string) => ({ id, tab: "map", language: "nb" });
  const checks = routeChecks(guide, "nb", {}, {
    missed: ["park"], overlaps: [["pier", "park"], ["park", "hill"]], missedWaypoints: [],
  });
  assert.deepEqual(checks.findings, [
    { reason: "missed", links: [map("park")] },
    { reason: "overlap", links: [map("pier"), map("park")] },
    { reason: "overlap", links: [map("park"), map("hill")] },
  ]);
});

test("missed waypoints link to the route map without changing stop counts or media checks", () => {
  const guide = route(stop("pier"));
  guide.waypoints = [
    { id: "bus", kind: "bus", note: "", radiusMeters: 10, point: { lat: 62.1, lng: 7 } },
    { id: "bridge", kind: "overpass", note: "Bruk broen.", radiusMeters: 5, point: { lat: 62, lng: 7.1 } },
  ];
  const checks = routeChecks(guide, "nb", {}, { ...clearMap, missedWaypoints: ["bus", "bridge"] });
  assert.equal(checks.positions, 1);
  assert.equal(checks.withoutAudio.length, 1);
  assert.equal(checks.withoutImages.length, 1);
  assert.deepEqual(checks.findings, [{ reason: "missedWaypoint", links: [
    { waypointId: "bus", tab: "map", language: "nb" }, { waypointId: "bridge", tab: "map", language: "nb" },
  ] }]);
});

test("empty titles and stops lead to the source editor, including media-only stops for Spaces", () => {
  const guide = route({ ...stop("pier"), title: "  ", text: "\n" }, { ...stop("hill"), text: "", audio: "nb" });
  guide.title = " ";
  const pier = { id: "pier", tab: "script", language: "nb" };
  const checks = routeChecks(guide, "nb", {}, clearMap);
  assert.deepEqual(checks.findings, [
    { reason: "routeTitle", links: [{ tab: "languages", language: "nb" }] },
    { reason: "stopTitle", links: [pier] },
    { reason: "emptyStop", links: [pier, { id: "hill", tab: "script", language: "nb" }] },
  ]);
});

test("optional media are separate from findings and count gallery images and selected-language audio", () => {
  const guide = route({ ...stop("pier"), audio: "nb" }, { ...stop("hill"), gallery: [{ id: "photo", source: "image", alt: "" }] });
  const first = updatePostTranslation(guide, "pier", "en", { title: "Pier", text: "Look!" });
  const translated = updatePostTranslation(first, "hill", "en", { title: "Hill", text: "Look!", audio: "en" });
  const checks = routeChecks(translated, "en", {}, clearMap);
  assert.deepEqual(checks.findings, []);
  assert.deepEqual(checks.withoutAudio, [{ id: "pier", tab: "translations", language: "en" }]);
  assert.deepEqual(checks.withoutImages, [{ id: "pier", tab: "images", language: "en" }]);
  assert.deepEqual(routeChecks(translated, "nb", {}, clearMap).withoutAudio, [{ id: "hill", tab: "script", language: "nb" }]);
});

test("a missing cover introduction, a missing stop and a partial translation lead to different editors", () => {
  const guide = route(stop("pier"), stop("park"));
  guide.description = "Velkommen";
  const translated = updatePostTranslation(guide, "park", "en", { title: "Park", text: " " });
  assert.deepEqual(routeChecks(translated, "en", {}, clearMap).findings, [
    { reason: "coverTranslation", links: [{ tab: "translations", language: "en" }] },
    { reason: "missingTranslation", links: [{ id: "pier", tab: "translations", language: "en" }] },
    { reason: "partialTranslation", links: [{ id: "park", tab: "translations", language: "en" }] },
  ]);
  assert.deepEqual(routeChecks(translated, "nb", {}, clearMap).findings, []);
});

test("a source edit flags the translation until it is reviewed again", () => {
  const guide = updatePostTranslation(route(stop("pier")), "pier", "en", { title: "Pier", text: "Look!" });
  const reviewed = markReviews({}, guide.stops, "en", true);
  const edited = { ...guide, stops: [{ ...guide.stops[0], text: "Se etter båter!" }] };
  const changed = reconcileReviews(guide, edited, reviewed);
  assert.deepEqual(routeChecks(edited, "en", changed, clearMap).findings, [
    { reason: "outdated", links: [{ id: "pier", tab: "translations", language: "en" }] },
  ]);
  assert.deepEqual(routeChecks(edited, "en", markReviews(changed, edited.stops, "en", true), clearMap).findings, []);
});

test("tasks count legacy clues and separate incomplete originals from questions using the original language", () => {
  const guide = route({ ...stop("pier"), text: "", clue: "Hva ser du?" }, {
    ...stop("park"), text: "", tasks: [
      { ...blankTaskText(), id: "a", kind: "choice", response: "none", prompt: "Farge?", options: ["Grønn", "Rød"],
        translations: { en: { ...blankTaskText(), prompt: "Colour?", options: ["Green", " "] } } },
      { ...blankTaskText(), id: "b", kind: "write", response: "lines" },
    ],
  });
  const first = updatePostTranslation(guide, "pier", "en", { title: "Pier", clue: "What do you see?" });
  const translated = updatePostTranslation(first, "park", "en", { title: "Park" });
  const checks = routeChecks(translated, "en", {}, clearMap);
  assert.equal(checks.tasks, 3);
  assert.equal(checks.finished, 2);
  assert.deepEqual(checks.findings, [
    { reason: "unfinishedTask", links: [{ id: "park", tab: "tasks", language: "nb" }] },
    { reason: "originalTask", links: [{ id: "park", tab: "tasks", language: "en" }] },
  ]);
});
