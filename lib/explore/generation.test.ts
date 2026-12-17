import assert from "node:assert/strict";
import test from "node:test";
import { emptyStop } from "./guide";
import { availableSuggestionSlots, DEFAULT_EXPLORE_PLAN, parseExploreGeneration, readGeneratedStops, restoreExplorePlan } from "./generation";
import { exploreGenerationPrompt } from "./generationPrompt";

const route = {
  ...DEFAULT_EXPLORE_PLAN, mode: "route", topic: "Langs havna", language: "nb", level: "B1",
  place: "Ålesund", categories: ["walk", "history"], count: 4, words: 90, notes: "Vi ser på murbygningene.",
};

test("route planning sends place, multiple categories, level, count and word target to the prompt", () => {
  const request = parseExploreGeneration(route);
  assert.ok(request);
  const [instruction, data] = exploreGenerationPrompt(request);
  assert.match(instruction.content, /exactly 4 distinct stops/);
  assert.match(instruction.content, /90 words/);
  assert.deepEqual(JSON.parse(data.content), {
    ...route, language: "Norsk (Bokmål)",
    categories: ["a city walk with nearby public viewpoints", "historical context supported by the teacher's facts"],
  });
});

test("route planning rejects missing place and out-of-range or unsupported choices", () => {
  for (const invalid of [{ place: " " }, { count: 9 }, { count: 2.5 }, { words: 251 },
    { categories: ["flight"] }, { categories: ["walk", "walk"] }, { level: "C3" }]) {
    assert.equal(parseExploreGeneration({ ...route, ...invalid }), null);
  }
});

test("single-stop generation uses a stop title without requiring place and generates no quiz", () => {
  const request = parseExploreGeneration({ ...route, mode: "stop", place: "", stopTitle: "Moloen", focus: "Se etter bølger" });
  assert.ok(request?.mode === "stop");
  assert.equal(request.stopTitle, "Moloen");
  assert.equal(request.focus, "Se etter bølger");
  assert.match(exploreGenerationPrompt(request)[0].content, /Leave the clue empty/);
  assert.equal(parseExploreGeneration({ ...route, mode: "stop", stopTitle: "", focus: "" }), null);
});

test("old drafts and open browser tabs have defaults; a placeholder alone takes no slot", () => {
  assert.deepEqual(restoreExplorePlan(undefined), DEFAULT_EXPLORE_PLAN);
  assert.equal(parseExploreGeneration({ topic: "Skogen", language: "nb", level: "A2" })?.mode, "legacy");
  assert.equal(availableSuggestionSlots([emptyStop("start")], 20), 20);
  assert.equal(availableSuggestionSlots([{ ...emptyStop("start"), point: { lat: 62, lng: 6 } }], 20), 19);
});

test("only complete suggestions of the requested count are accepted", () => {
  const stop = { title: "  Moloen ", text: " Lytt ved havet. ", clue: "", point: { lat: 62, lng: 6 } };
  assert.equal(readGeneratedStops({ stops: [stop] }, 2), null);
  assert.equal(readGeneratedStops({ stops: [{ ...stop, text: " " }] }, 1), null);
  assert.deepEqual(readGeneratedStops({ stops: [stop] }, 1), [
    { title: "Moloen", text: "Lytt ved havet.", clue: "" },
  ]);
});
