import assert from "node:assert/strict";
import test from "node:test";
import { emptyStop } from "./guide";
import { availableSuggestionSlots, DEFAULT_EXPLORE_PLAN, parseExploreGeneration, readExploreGenerationResult, readGeneratedStops, readKnownStops, restoreExplorePlan } from "./generation";
import { exploreGenerationPrompt } from "./generationPrompt";

const route = {
  ...DEFAULT_EXPLORE_PLAN, mode: "route", topic: "Langs havna", language: "nb", level: "B1",
  place: "Ålesund", categories: ["walk", "history"], count: 4, words: 90, notes: "Vi ser på murbygningene.",
};

test("route planning sends place, multiple categories, level, count and word target to the prompt", () => {
  const request = parseExploreGeneration(route);
  assert.ok(request);
  const [instruction, data] = exploreGenerationPrompt(request);
  assert.match(instruction.content, /at most 4 distinct stops/);
  assert.match(instruction.content, /statues-only guide cannot use a park/);
  assert.match(instruction.content, /90 words/);
  assert.deepEqual(JSON.parse(data.content), {
    ...route, language: "Norsk (Bokmål)", knownStops: [],
    categories: ["a walking route; keep stops close together within the named area", "historical context supported by the teacher's facts"],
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
  assert.match(exploreGenerationPrompt(request)[0].content, /leave the clue empty/i);
  assert.equal(parseExploreGeneration({ ...route, mode: "stop", stopTitle: "", focus: "" }), null);
});

test("old drafts and open browser tabs have defaults; a placeholder alone takes no slot", () => {
  assert.deepEqual(restoreExplorePlan(undefined), DEFAULT_EXPLORE_PLAN);
  assert.equal(restoreExplorePlan({ place: "Ålesund sentrum" }).knownStops, "");
  assert.equal(restoreExplorePlan({ knownStops: "Avisgutten" }).knownStops, "Avisgutten");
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

test("new route plans keep only named stops, with a partial result instead of filling the route", () => {
  const request = parseExploreGeneration({ ...route, place: "Ålesund sentrum", categories: ["walk", "statues"],
    knownStops: "Avisgutten\n\nEt annet lærerpunkt\nAVISGUTTEN", notes: "Bare statuer." });
  assert.ok(request?.mode === "route");
  assert.deepEqual(request.knownStops, ["Avisgutten", "Et annet lærerpunkt"]);
  const [instruction, data] = exploreGenerationPrompt(request);
  assert.match(instruction.content, /If knownStops is nonempty, use only those names/);
  const context = JSON.parse(data.content);
  assert.equal(context.place, "Ålesund sentrum");
  assert.equal(context.notes, "Bare statuer.");
  assert.match(context.categories[1], /every stop/);
  const stop = { text: "Se på figuren.", clue: "" };
  assert.deepEqual(readExploreGenerationResult({ stops: [
    { ...stop, title: "Parken" }, { ...stop, title: "avisgutten" }, { ...stop, title: "Avisgutten" },
  ] }, request), [{ ...stop, title: "Avisgutten" }]);
  assert.deepEqual(readExploreGenerationResult({ stops: [] }, request), []);
  assert.equal(readKnownStops("x".repeat(121)), null);
  assert.equal(readKnownStops(Array.from({ length: 9 }, (_, index) => String(index)).join("\n")), null);
});

test("route requests from earlier browser tabs still require the exact number of stops", () => {
  const request = parseExploreGeneration({ ...route, knownStops: undefined });
  assert.ok(request?.mode === "route");
  assert.equal(request.knownStops, undefined);
  assert.equal(readExploreGenerationResult({ stops: [] }, request), null);
});

test("post manuscripts inherit guide context and use the more specific location supplied by the teacher", () => {
  const request = parseExploreGeneration({ ...route, place: "Ålesund sentrum", categories: ["statues"],
    mode: "stop", stopTitle: "Avisgutten", stopLocation: "Ved bygningen på lærerens rute", focus: "Se på figuren." });
  assert.ok(request?.mode === "stop");
  const [instruction, data] = exploreGenerationPrompt(request);
  assert.match(instruction.content, /use stopLocation to identify this particular stop/);
  const context = JSON.parse(data.content);
  assert.equal(context.place, "Ålesund sentrum");
  assert.equal(context.level, "B1");
  assert.equal(context.stopLocation, "Ved bygningen på lærerens rute");
  assert.equal(context.knownStops, undefined);
  const stop = { text: "Se på figuren.", clue: "" };
  assert.equal(readExploreGenerationResult({ stops: [{ ...stop, title: "Parken" }] }, request), null);
  assert.deepEqual(readExploreGenerationResult({ stops: [{ ...stop, title: "Avisgutten" }] }, request), [
    { ...stop, title: "Avisgutten" },
  ]);
});
